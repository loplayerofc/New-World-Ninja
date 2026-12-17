import {
  ELEMENTS,
  DEFAULT_BOT,
  lineageKind,
  DOJUTSUS,
  ELEMENT_COLOR,
  ELEMENT_JUTSU,
  ELEMENT_LABEL,
  INV_SLOTS,
  MASTERY_MAX,
  MONSTERS,
  NPCS,
  RANKS,
  RANK_LABEL,
  RARITIES,
  RARITY_LABEL,
  RESPEC_COST,
  SAGA_NAMES,
  SHOP_STOCK,
  STAGE_LABEL,
  TUNE,
  atkFor,
  chakraMaxFor,
  consumableEffect,
  equipBonus,
  fusionById,
  fusionCost,
  fusionElements,
  fusionPoints,
  hpMaxFor,
  itemBasePrice,
  missionAt,
  newTree,
  pointsFree,
  rankIndex,
  ocularStage,
  xpToNext,
  type BotConfig,
  type DropTable,
  type Dojutsu,
  type DojutsuId,
  type Element,
  type EquipSlot,
  type Fusion,
  type InvStack,
  type Look,
  type VillageId,
  type Mission,
  type MonsterDef,
  type MonsterId,
  type NpcDef,
  type PoolItem,
  type Rank,
  type Rarity,
  type Run,
  type TreeState,
} from "./constants";
import { World, hash2, type PathStep, type SpawnPoint } from "./world";
import { zonesForMonsters } from "./locations";
import { TREE, aggregate, nodesFromMastery, type Mods } from "./skilltree";
import type { PlayerAnimation } from "./playerAnimations";

export type Dir = 0 | 1 | 2 | 3; // S, W, E, N

export interface SaveData {
  v: 1;
  name: string;
  look: Look;
  elements: [Element, Element];
  level: number;
  xp: number;
  ryo: number;
  hp: number;
  chakra: number;
  rank: Rank;
  tree: TreeState;
  run: Run;
  inventory: (InvStack | null)[];
  equipment: Partial<Record<EquipSlot, InvStack>>;
  hotbar: [Element, Element];
  pos: { x: number; y: number };
  kills: number;
  playSeconds: number;
  dayPhase: number;
  dojutsu?: DojutsuId;
  story?: number[]; // capítulos já desbloqueados
  prologueSeen?: boolean;
  tutorialDone?: boolean;
  bot?: Partial<BotConfig>;
}

export function newSave(name: string, look: Look, elements: [Element, Element], dojutsu: DojutsuId): SaveData {
  if (!DOJUTSUS[dojutsu] || lineageKind(DOJUTSUS[dojutsu]) !== "dojutsu") throw new Error("Escolha uma técnica ocular.");
  const level = 8;
  return {
    v: 1,
    name,
    look: { ...look, skin: "#e8b98a" },
    elements,
    level,
    xp: 0,
    ryo: 120,
    hp: hpMaxFor(level, "aluno"),
    chakra: chakraMaxFor(level, "aluno"),
    rank: "aluno",
    tree: newTree(elements),
    run: { sagaIndex: 0, missionIndex: 0, count: 0 },
    inventory: [
      { itemId: 10541, rarity: "comum", count: 3 },
      { itemId: 10540, rarity: "comum", count: 2 },
      { itemId: 2689, rarity: "comum", count: 4 },
      ...Array.from({ length: INV_SLOTS - 3 }, () => null),
    ],
    equipment: {},
    hotbar: [elements[0], elements[1]],
    pos: { x: 0, y: 0 },
    kills: 0,
    playSeconds: 0,
    dayPhase: 0.79,
    dojutsu,
    story: [],
    prologueSeen: false,
    tutorialDone: false,
  };
}

export type LogKind = "info" | "combat" | "loot" | "quest" | "system" | "npc" | "danger";
export type SfxName =
  | "hit" | "kunai" | "fire" | "water" | "wind" | "earth" | "lightning" | "fusion"
  | "kawarimi" | "pickup" | "levelup" | "rank" | "hurt" | "die" | "potion" | "click" | "quest" | "travel";
export type GameEvent =
  | { t: "log"; text: string; kind: LogKind }
  | { t: "toast"; title: string; sub?: string; kind: "level" | "quest" | "rank" | "loot" | "info" | "saga" }
  | { t: "sfx"; name: SfxName }
  | { t: "look" }
  | { t: "death" }
  | { t: "respawn" }
  | { t: "story"; chapter: number };

interface Mover {
  x: number;
  y: number;
  fx: number;
  fy: number;
  t0: number;
  dur: number;
  dir: Dir;
}
export interface Player extends Mover {
  path: PathStep[];
  castUntil: number;
  invulnUntil: number;
  dead: boolean;
  deadAt: number;
  lastCombat: number;
  pendingTalk: string | null;
  walkPhase: number;
  /** Visual-only state; never serialized and never changes combat timing. */
  visualAction: PlayerAnimation | null;
  visualStarted: number;
  visualUntil: number;
}
export interface Monster extends Mover {
  uid: number;
  def: MonsterDef;
  hp: number;
  hpMax: number;
  home: { x: number; y: number };
  spawn: SpawnPoint;
  nextAtk: number;
  nextMove: number;
  atkUntil: number;
  stunUntil: number;
  aggro: boolean;
  flashUntil: number;
  wanderAt: number;
  dying: number; // 0 = vivo; senão, instante da morte
  elite: boolean;
}
export interface Npc extends Mover {
  def: NpcDef;
}

export type ProjKind = "kunai" | "fire" | "water" | "earth" | "fusion";
export interface Proj {
  kind: ProjKind;
  x: number;
  y: number;
  tx: number;
  ty: number;
  speed: number;
  target: Monster | null;
  color: string;
  color2: string;
  rot: number;
  onHit: () => void;
  born: number;
}

export type Fx =
  | { k: "text"; x: number; y: number; text: string; color: string; t0: number; dur: number; big?: boolean }
  | { k: "p"; x: number; y: number; vx: number; vy: number; t0: number; dur: number; color: string; size: number; glow?: boolean; grav?: number }
  | { k: "ring"; clip?: string; x: number; y: number; r: number; color: string; t0: number; dur: number }
  | { k: "bolt"; pts: [number, number][]; color: string; t0: number; dur: number }
  | { k: "spike"; x: number; y: number; color: string; t0: number; dur: number }
  | { k: "log"; x: number; y: number; t0: number; dur: number }
  | { k: "slash"; x: number; y: number; dir: Dir; color: string; t0: number; dur: number };

export interface Stats {
  atk: number;
  hpMax: number;
  chakraMax: number;
}

export interface TravelDest {
  id: string;
  label: string;
  hint: string;
  x: number;
  y: number;
  group: string;
  kind: "vila" | "zona";
  lv?: [number, number];
  crest?: VillageId;
  major?: boolean;
  mobs?: MonsterId[];
  r?: number;
}

export const EXTRA = [
  {key:"9", name:"Projétil de pedra", desc:"Impacto em um alvo a até 8 casas", cost:16, cd:4800, el:"terra"},
  {key:"0", name:"Pulso de chakra", desc:"Atinge inimigos a até 2 casas", cost:22, cd:7000, el:"yin"},
  {key:"R", name:"Palma medicinal", desc:"Recupera 20% da vida máxima", cost:24, cd:15000, el:"yang"},
  {key:"F", name:"Arco elétrico", desc:"Até três inimigos a até 6 casas", cost:28, cd:9500, el:"raio"},
] as const;
export const SLOT_COUNT = 8 + EXTRA.length;
const STEP_MS = 140;
const RANGE = 6;
const DAY_MS = 20 * 60 * 1000;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export class GameEngine {
  world: World;
  drops: DropTable;
  save: SaveData;
  now = 0;
  p: Player;
  monsters: Monster[] = [];
  npcs: Npc[] = [];
  projs: Proj[] = [];
  fx: Fx[] = [];
  target: Monster | null = null;
  autoHunt = false;
  held = { dx: 0, dy: 0 };
  cdEnd: number[] = new Array(SLOT_COUNT).fill(0);
  cdMax: number[] = new Array(SLOT_COUNT).fill(1);
  gcdUntil = 0;
  shake = 0;
  stats: Stats = { atk: 10, hpMax: 100, chakraMax: 100 };
  travelDests: TravelDest[] = [];
  travelCdUntil = 0;
  dashCdUntil = 0;
  djUntil = 0;
  mods: Mods = { el: {} };
  // contadores usados pelo tutorial
  moved = 0;
  talks = 0;
  travels = 0;
  casts = 0;
  dashCdMax = 3200;
  zone = "";
  private accZone = 0;
  dayPhase: number;
  flash = 0; // brilho de tela (jutsus grandes)
  private listeners: ((e: GameEvent) => void)[] = [];
  private uid = 1;
  private items = new Map<number, PoolItem>();
  private accSpawn = 0;
  private accAuto = 0;
  private autoNote = 0;

  constructor(world: World, drops: DropTable, save: SaveData) {
    this.world = world;
    this.drops = drops;
    this.save = save;
    this.dayPhase = save.dayPhase;
    for (const e of ELEMENTS) if (save.tree.mastery[e] == null) save.tree.mastery[e] = 0; // saves antigos (antes de Yin/Yang)
    this.ensureTree();
    for (const it of drops.pool) this.items.set(it.itemId, it);
    this.recompute();
    const start =
      save.pos.x > 0 && world.isReach(save.pos.x, save.pos.y) ? save.pos : world.nearestWalkable(world.plaza.x, world.plaza.y + 2, 12, true) ?? world.plaza;
    this.p = {
      x: start.x, y: start.y, fx: start.x, fy: start.y, t0: -1000, dur: 1, dir: 0,
      path: [], castUntil: 0, invulnUntil: 0, dead: false, deadAt: 0, lastCombat: -10000, pendingTalk: null, walkPhase: 0,
      visualAction: null, visualStarted: 0, visualUntil: 0,
    };
    if (save.hp <= 0) save.hp = this.stats.hpMax;
    save.hp = Math.min(save.hp, this.stats.hpMax);
    save.chakra = Math.min(save.chakra, this.stats.chakraMax);
    this.placeNpcs();
    this.buildTravel();
  }

  // ------------------------------------------------------------------ eventos
  on(fn: (e: GameEvent) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
  private emit(e: GameEvent) {
    for (const l of this.listeners) l(e);
  }
  log(text: string, kind: LogKind = "info") {
    this.emit({ t: "log", text, kind });
  }
  sfx(name: SfxName) {
    this.emit({ t: "sfx", name });
  }
  private playPlayerAnimation(animation: PlayerAnimation, duration: number) {
    if (this.p.dead && animation !== "death") return;
    this.p.visualAction = animation;
    this.p.visualStarted = this.now;
    this.p.visualUntil = this.now + duration;
  }
  toast(title: string, sub: string | undefined, kind: "level" | "quest" | "rank" | "loot" | "info" | "saga") {
    this.emit({ t: "toast", title, sub, kind });
  }

  // ------------------------------------------------------------------ estatísticas
  recompute() {
    const s = this.save;
    let atk = atkFor(s.level, s.rank);
    let hp = hpMaxFor(s.level, s.rank);
    let ck = chakraMaxFor(s.level, s.rank);
    for (const slot of ["arma", "armadura", "acessorio"] as EquipSlot[]) {
      const it = s.equipment[slot];
      if (!it) continue;
      const b = equipBonus(slot, it.rarity);
      atk += b.atk;
      hp += b.hp;
      ck += b.chakra;
    }
    let masterySum = 0;
    for (const e of ELEMENTS) masterySum += s.tree.mastery[e];
    const mult = 1 + 0.1 * s.tree.equipped.passiva.length + 0.02 * masterySum;
    const fx = DOJUTSUS[s.dojutsu ?? "nenhum"].fx;
    const djk = 1 + (fx.chakraP ?? 0) + (fx.chakraPR ?? 0) * ocularStage(s.rank);
    this.mods = aggregate(s.tree.nodes ?? nodesFromMastery(s.tree.mastery));
    const m = this.mods;
    this.stats = {
      atk: atk * mult * Math.max(0.3, 1 + (fx.atkP ?? 0) + (m.atkP ?? 0)),
      hpMax: Math.round(hp * Math.max(0.4, 1 + (fx.hpP ?? 0) + (m.hpP ?? 0))),
      chakraMax: Math.round(ck * Math.max(0.4, djk + (m.chakraP ?? 0))),
    };
  }

  // ------------------------------------------------------------------ dojutsu
  get dj(): Dojutsu {
    return DOJUTSUS[this.save.dojutsu ?? "nenhum"];
  }
  get djStage(): number {
    return ocularStage(this.save.rank);
  }
  get djActive(): boolean {
    return this.now < this.djUntil;
  }
  get djNight(): boolean {
    return this.djActive && !!this.dj.fx.night;
  }
  get djShowHp(): boolean {
    return this.djActive && !!this.dj.fx.showHp;
  }
  get djRemaining(): number {
    return Math.max(0, this.djUntil - this.now);
  }

  get mission(): Mission {
    const m = missionAt(this.save.run);
    if (m.type === "kill") m.progress = this.save.run.count;
    return m;
  }
  get sagaName(): string {
    return SAGA_NAMES[this.save.run.sagaIndex % SAGA_NAMES.length];
  }
  get pointsFree(): number {
    return pointsFree(this.save.tree);
  }
  get clock(): { h: number; m: number } {
    const t = (this.dayPhase % 1) * 24;
    return { h: Math.floor(t), m: Math.floor((t % 1) * 60) };
  }
  itemInfo(itemId: number): PoolItem | undefined {
    return this.items.get(itemId);
  }

  // ------------------------------------------------------------------ mundo
  private placeNpcs() {
    const used = new Set<string>();
    for (const def of NPCS) {
      const ax = this.world.plaza.x + def.dx;
      const ay = this.world.plaza.y + def.dy;
      let spot: { x: number; y: number } | null = null;
      for (let r = 0; r < 10 && !spot; r++) {
        const c = this.world.nearestWalkable(ax, ay, 8 + r, true);
        if (c && !used.has(c.x + "," + c.y)) spot = c;
        else if (c) {
          // tenta vizinhos
          for (let dy = -1; dy <= 1 && !spot; dy++)
            for (let dx = -1; dx <= 1 && !spot; dx++) {
              const px = c.x + dx + r;
              const py = c.y + dy;
              if (this.world.isReach(px, py) && !used.has(px + "," + py)) spot = { x: px, y: py };
            }
        }
      }
      const s = spot ?? this.world.plaza;
      used.add(s.x + "," + s.y);
      this.npcs.push({ def, x: s.x, y: s.y, fx: s.x, fy: s.y, t0: -1000, dur: 1, dir: 0 });
    }
  }

  private buildTravel() {
    const pl = this.world.plaza;
    const dests: TravelDest[] = [{ id: "plaza", label: "Praça de Konoha", hint: "Zona segura, NPCs e loja", x: pl.x, y: pl.y + 2, group: "Vilas", kind: "vila", crest: "konoha", major: true }];
    // arredores: o lobo mais próximo (regra original)
    let best: SpawnPoint | null = null;
    let bd = 1e9;
    for (const sp of this.world.spawns) {
      if (sp.type !== "wolf") continue;
      const d = dist(sp, pl);
      if (d >= 30 && d < bd) {
        bd = d;
        best = sp;
      }
    }
    if (best) dests.push({ id: "arredores", label: "Arredores de Konoha", hint: "Ratos e lobos · nível 1-8", x: best.x, y: best.y, group: "Continente de Konoha", kind: "zona", lv: [1, 8], mobs: ["mouse", "wolf"], r: 45 });
    for (const l of this.world.locs) {
      // zonas de caça: pousa dentro do acampamento mais próximo do centro (há monstros por perto)
      let lx = l.x;
      let ly = l.y;
      if (l.kind === "zona") {
        let cd = 1e9;
        for (const sp of this.world.spawns) {
          const d = Math.hypot(sp.x - l.x, sp.y - l.y);
          if (d < l.r * 0.9 && d < cd) {
            cd = d;
            lx = sp.x;
            ly = sp.y;
          }
        }
        // pousa ~9 tiles ao lado do acampamento (monstros só nascem a 7+ tiles do jogador)
        if (cd < 1e9) {
          for (const [ox, oy] of [[9, 2], [-9, 2], [2, 9], [2, -9], [8, 8], [-8, -8]]) {
            const q = this.world.nearestWalkable(lx + ox, ly + oy, 5, true);
            if (q && Math.hypot(q.x - lx, q.y - ly) >= 8) {
              lx = q.x;
              ly = q.y;
              break;
            }
          }
        }
      }
      dests.push({
        id: l.id,
        label: l.name,
        hint: l.hint,
        x: lx,
        y: ly,
        group: l.region,
        kind: l.kind,
        lv: l.kind === "zona" ? l.lv : undefined,
        crest: l.crest,
        major: l.major,
        mobs: l.kind === "zona" ? l.mobs.map(([m]) => m) : undefined,
        r: l.r,
      });
    }
    for(const d of dests) {
      const center=this.world.hunts.get(d.id);
      if(center) Object.assign(d,center,{r:10,hint:"Hunt · H para caçar aqui · "+d.hint});
    }
    this.travelDests = dests;
  }

  /** Melhor destino de caça para os monstros pedidos (respeitando o nível do jogador). */
  zoneForMonsters(types: MonsterId[]): TravelDest | null {
    if ((types.includes("mouse") || types.includes("wolf")) && this.save.level <= 14) {
      const a = this.travelDests.find((d) => d.id === "arredores");
      if (a) return a;
    }
    const zs = zonesForMonsters(types);
    const lvl = this.save.level;
    const pick = zs.find((z) => z.lv[0] <= lvl + 6) ?? zs[0];
    return (pick && this.travelDests.find((d) => d.id === pick.id)) || null;
  }

  occupied(x: number, y: number, ignore?: object): boolean {
    if (this.p !== ignore && this.p.x === x && this.p.y === y) return true;
    for (const m of this.monsters) if (m !== ignore && m.dying === 0 && m.x === x && m.y === y) return true;
    for (const n of this.npcs) if (n !== ignore && n.x === x && n.y === y) return true;
    return false;
  }
  monsterAt(x: number, y: number): Monster | null {
    for (const m of this.monsters) if (m.dying === 0 && m.x === x && m.y === y) return m;
    return null;
  }
  npcAt(x: number, y: number): Npc | null {
    for (const n of this.npcs) if (n.x === x && n.y === y) return n;
    return null;
  }
  renderPos(e: Mover): { x: number; y: number } {
    const t = clamp((this.now - e.t0) / e.dur, 0, 1);
    return { x: e.fx + (e.x - e.fx) * t, y: e.fy + (e.y - e.fy) * t };
  }
  isMoving(e: Mover): boolean {
    return this.now < e.t0 + e.dur;
  }

  // ------------------------------------------------------------------ efeitos
  private text(x: number, y: number, text: string, color: string, big = false) {
    this.fx.push({ k: "text", x, y, text, color, t0: this.now, dur: big ? 1400 : 900, big });
  }
  burst(x: number, y: number, color: string, n: number, speed = 3, glow = true, size = 2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random()) * speed;
      this.fx.push({ k: "p", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: this.now, dur: 350 + Math.random() * 450, color, size: size + Math.random() * 2, glow });
    }
  }
  private poof(x: number, y: number) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 0.6 + Math.random() * 1.6;
      this.fx.push({ k: "p", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.4, t0: this.now, dur: 500 + Math.random() * 400, color: Math.random() < 0.5 ? "#e8e8f0" : "#b8b8c8", size: 4 + Math.random() * 4, grav: -0.5 });
    }
  }
  private startStep(e: Mover, nx: number, ny: number, dur: number) {
    if (e === this.p) {
      this.moved++;
      this.p.walkPhase ^= 1;
    }
    e.fx = e.x;
    e.fy = e.y;
    e.x = nx;
    e.y = ny;
    e.t0 = this.now;
    e.dur = dur;
  }
  private faceTo(e: Mover, tx: number, ty: number) {
    const dx = tx - e.x;
    const dy = ty - e.y;
    if (dx === 0 && dy === 0) return;
    if (Math.abs(dx) > Math.abs(dy)) e.dir = dx < 0 ? 1 : 2;
    else e.dir = dy < 0 ? 3 : 0;
  }

  // ------------------------------------------------------------------ entrada
  setHeld(dx: number, dy: number) {
    this.held.dx = dx;
    this.held.dy = dy;
    if (dx || dy) {
      this.p.path = [];
      this.p.pendingTalk = null;
    }
  }

  clickTile(tx: number, ty: number) {
    if (this.p.dead) return;
    const m = this.monsterAt(tx, ty);
    if (m) {
      this.setTarget(m);
      return;
    }
    const n = this.npcAt(tx, ty);
    if (n) {
      if (dist(this.p, n) <= 2) {
        this.emitTalk(n.def.id);
      } else {
        const path = this.world.findPath(this.p.x, this.p.y, n.x, n.y, 48, (x, y) => this.occupied(x, y, this.p), 1);
        if (path) {
          this.p.path = path;
          this.p.pendingTalk = n.def.id;
        } else this.log("Não há caminho até lá.", "system");
      }
      return;
    }
    if (!this.world.isWalkable(tx, ty)) return;
    const path = this.world.findPath(this.p.x, this.p.y, tx, ty, 48, (x, y) => this.occupied(x, y, this.p), 0);
    if (path && path.length) {
      this.p.path = path;
      this.p.pendingTalk = null;
      this.target = null;
      this.fx.push({ k: "ring", x: tx + 0.5, y: ty + 0.5, r: 0.45, color: "#ffffff", t0: this.now, dur: 450 });
    } else this.log("Não há caminho até lá.", "system");
  }

  setTarget(m: Monster | null) {
    this.target = m;
    if (m) this.sfx("click");
  }

  cycleTarget() {
    if (this.p.dead) return;
    let best: Monster | null = null;
    let bd = 99;
    for (const m of this.monsters) {
      if (m.dying) continue;
      const d = dist(m, this.p);
      if (d < bd && d <= 12 && m !== this.target) {
        bd = d;
        best = m;
      }
    }
    if (best) this.setTarget(best);
    else if (!this.target) this.log("Nenhum inimigo por perto.", "system");
  }

  toggleAuto() {
    this.autoHunt = !this.autoHunt;
    this.log(this.autoHunt ? "Caça automática ligada (H)." : "Caça automática desligada.", "system");
    this.sfx("click");
  }

  private emitTalk(npcId: string) {
    this.p.pendingTalk = null;
    this.p.path = [];
    this.talkRequested = npcId;
  }
  talkRequested: string | null = null;

  interact() {
    if (this.p.dead) return;
    let best: Npc | null = null;
    let bd = 99;
    for (const n of this.npcs) {
      const d = dist(n, this.p);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    if (best && bd <= 2) {
      this.faceTo(this.p, best.x, best.y);
      this.emitTalk(best.def.id);
    } else this.log("Ninguém por perto para conversar.", "system");
  }

  // Chamado pela UI ao fechar o diálogo.
  finishTalk(npcId: string) {
    this.talks++;
    const m = this.mission;
    if (m.type === "talk" && m.npc === npcId) {
      const def = NPCS.find((n) => n.id === npcId);
      this.log(`${def?.name ?? "NPC"}: "Missão cumprida. Bom trabalho, ${this.save.name}!"`, "npc");
      this.completeMission();
    }
  }

  // ------------------------------------------------------------------ atualização
  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 100);
    this.now += dt;
    this.save.playSeconds += dt / 1000;
    this.dayPhase = (this.dayPhase + dt / DAY_MS) % 1;
    this.save.dayPhase = this.dayPhase;
    this.shake = Math.max(0, this.shake - dt / 300);
    this.flash = Math.max(0, this.flash - dt / 450);
    this.updatePlayer(dt);
    this.updateMonsters(dt);
    this.updateProjs(dt);
    this.accSpawn += dt;
    if (this.accSpawn > 350) {
      this.accSpawn = 0;
      this.manageSpawns();
    }
    this.accZone += dt;
    if (this.accZone > 500) {
      this.accZone = 0;
      this.checkZone();
    }
    this.accAuto += dt;
    if (this.accAuto > 260) {
      this.accAuto = 0;
      if (this.autoHunt && !this.p.dead) this.autoThink();
    }
    // fx
    if (this.fx.length) {
      const keep: Fx[] = [];
      for (const f of this.fx) if (this.now < f.t0 + f.dur) keep.push(f);
      this.fx = keep.length > 500 ? keep.slice(keep.length - 500) : keep;
    }
    // sincroniza posição salva
    this.save.pos.x = this.p.x;
    this.save.pos.y = this.p.y;
  }

  private checkZone() {
    const p = this.p;
    const z = this.world.zoneInfo(p.x, p.y);
    if (z.name === this.zone) return;
    const first = this.zone === "";
    this.zone = z.name;
    if (!first) this.toast(z.name, z.hint, "info");
  }

  // Shunshin no Jutsu: avanço relâmpago de até 4 tiles com invulnerabilidade curta
  get dashRemaining(): number {
    return Math.max(0, this.dashCdUntil - this.now);
  }
  dash(): boolean {
    const p = this.p;
    const s = this.save;
    if (p.dead || this.now < this.dashCdUntil) return false;
    if (s.chakra < 12) {
      this.text(p.x + 0.5, p.y, "Sem chakra", "#7aa8ff");
      return false;
    }
    let dx = this.held.dx;
    let dy = this.held.dy;
    if (!dx && !dy) {
      const dirs: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
      [dx, dy] = dirs[p.dir];
    }
    let n = 0;
    for (let k = 1; k <= 4; k++) {
      const nx = p.x + dx * k;
      const ny = p.y + dy * k;
      if (!this.world.isWalkable(nx, ny) || this.occupied(nx, ny, p)) break;
      n = k;
    }
    if (n === 0) {
      this.text(p.x + 0.5, p.y, "Bloqueado", "#aab");
      return false;
    }
    s.chakra -= 12;
    const ox = p.x;
    const oy = p.y;
    const from = this.renderPos(p); // continua do ponto visual atual (sem "pulo" se estava andando)
    p.path = [];
    this.faceTo(p, p.x + dx, p.y + dy);
    this.startStep(p, ox + dx * n, oy + dy * n, 120);
    this.playPlayerAnimation("dash", 340);
    p.fx = from.x;
    p.fy = from.y;
    p.invulnUntil = Math.max(p.invulnUntil, this.now + 520);
    this.dashCdUntil = this.now + this.dashCdMax;
    for (let k = 0; k <= n; k++) {
      this.burst(ox + dx * k + 0.5, oy + dy * k + 0.6, k % 2 ? "#9fe8ff" : "#ffffff", 5, 1.2, true, 3);
    }
    this.sfx("wind");
    return true;
  }

  private regen(dt: number) {
    const s = this.save;
    const st = this.stats;
    const calm = this.now - this.p.lastCombat > 4500;
    if (calm && s.hp < st.hpMax) s.hp = Math.min(st.hpMax, s.hp + st.hpMax * 0.012 * (dt / 1000) * (1 + (this.mods.regenHp ?? 0)));
    if (s.chakra < st.chakraMax) s.chakra = Math.min(st.chakraMax, s.chakra + (2 + st.chakraMax * 0.012) * (dt / 1000) * (calm ? 1.6 : 1) * (this.djActive ? this.dj.fx.regenA ?? 1 : 1) * (1 + (this.mods.regenCk ?? 0)));
  }

  private updatePlayer(dt: number) {
    const p = this.p;
    if (p.dead) {
      if (this.now - p.deadAt > 3000) this.respawn();
      return;
    }
    this.regen(dt);
    if (
      this.target &&
      (
        this.target.dying ||
        dist(this.target, p) > 16 ||
        (this.autoHunt && (
          this.target.spawn.regionId !== this.world.huntRegionAt(p.x, p.y) ||
          this.world.huntRegionAt(this.target.x, this.target.y) !== this.world.huntRegionAt(p.x, p.y)
        ))
      )
    ) {
      this.target = null;
    }

    const ready = this.now >= p.t0 + p.dur;
    if (ready) {
      const { dx, dy } = this.held;
      if (dx || dy) {
        this.tryStep(dx, dy);
      } else if (p.path.length) {
        const n = p.path[0];
        if (this.world.isWalkable(n.x, n.y) && !this.occupied(n.x, n.y, p) && Math.abs(n.x - p.x) + Math.abs(n.y - p.y) === 1) {
          this.faceTo(p, n.x, n.y);
          this.startStep(p, n.x, n.y, STEP_MS);
          p.path.shift();
        } else {
          p.path = [];
        }
        if (!p.path.length && p.pendingTalk) {
          const npc = this.npcs.find((q) => q.def.id === p.pendingTalk);
          if (npc && dist(npc, p) <= 2) {
            this.faceTo(p, npc.x, npc.y);
            this.emitTalk(npc.def.id);
          }
          p.pendingTalk = null;
        }
      } else if (this.target) {
        const t = this.target;
        const d = dist(t, p);
        const want = this.autoHunt ? 3 : 4;
        if (d > RANGE - 1 || (d > want && this.autoHunt)) {
          const regionId = this.autoHunt ? this.world.huntRegionAt(p.x, p.y) : "";
          const path = this.world.findPath(
            p.x,
            p.y,
            t.x,
            t.y,
            30,
            (x, y) => this.occupied(x, y, p) || (this.autoHunt && (this.world.campAt(x,y)!==this.world.campAt(p.x,p.y) || this.world.huntRegionAt(x, y) !== regionId)),
            want,
          );
          if (path && path.length) {
            const n = path[0];
            this.faceTo(p, n.x, n.y);
            this.startStep(p, n.x, n.y, STEP_MS);
          }
        }
      }
    }
    // ataque automático
    if (this.target && !this.target.dying && dist(this.target, p) <= RANGE && this.now >= this.cdEnd[0] && this.now >= this.gcdUntil) {
      this.castSlot(0);
    }
  }

  private tryStep(dx: number, dy: number): boolean {
    const p = this.p;
    if (dx && dy) dy = 0;
    p.dir = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : 0;
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!this.world.isWalkable(nx, ny)) return false;
    if (this.occupied(nx, ny, p)) return false;
    this.startStep(p, nx, ny, STEP_MS);
    return true;
  }

  // ------------------------------------------------------------------ monstros
  private manageSpawns() {
    const p = this.p;
    const ACT = 30;
    // despawn longe
    for (const m of this.monsters) {
      if (m.dying === 0 && dist(m, p) > ACT + 12) {
        m.spawn.alive = false;
        // Ao descarregar a área, espaça a reposição para evitar todos os pontos ressurgindo juntos.
        m.spawn.respawnAt = this.now + 2500 + Math.random() * 3500;
        m.dying = -1;
      }
    }
    this.monsters = this.monsters.filter((m) => m.dying !== -1 && !(m.dying > 0 && this.now - m.dying > 700));
    if (this.target && !this.monsters.includes(this.target)) this.target = null;
    // spawn perto
    for (const s of this.world.spawns) {
      if (s.alive || this.now < s.respawnAt) continue;
      const d = dist(s, p);
      if (d > ACT || d < (s.camp ? 3 : 5)) continue;
      if (this.occupied(s.x, s.y)) continue;
      const def = MONSTERS[s.type];
      // ~6% dos inimigos (exceto ratos) nascem como ELITE: mais vida, mais dano, muito mais recompensa
      const elite = def.id !== "mouse" && Math.random() < 0.06 && !this.monsters.some((q) => q.elite && !q.dying);
      const hpMax = elite ? Math.round(def.hp * 2.6) : def.hp;
      const m: Monster = {
        x: s.x, y: s.y, fx: s.x, fy: s.y, t0: -1000, dur: 1, dir: 0,
        uid: this.uid++, def, hp: hpMax, hpMax, home: { x: s.x, y: s.y }, spawn: s,
        nextAtk: this.now + 800, nextMove: this.now + 300 + Math.random() * 500, atkUntil: 0, stunUntil: 0, aggro: false,
        flashUntil: 0, wanderAt: this.now + 1000 + Math.random() * 3000, dying: 0, elite,
      };
      s.alive = true;
      this.monsters.push(m);
      if (elite && d <= 16) this.log(`★ Um ${def.name} ELITE surgiu por perto! Cuidado, mas a recompensa é grande.`, "danger");
    }
  }

  private updateMonsters(dt: number) {
    void dt;
    const p = this.p;
    for (const m of this.monsters) {
      if (m.dying !== 0) continue;
      if (this.now < m.stunUntil) continue;
      const d = dist(m, p);
      const moving = this.now < m.t0 + m.dur;
      const inside = (x:number,y:number) => this.world.campAt(x,y) === m.spawn.camp;
      const crowded = m.spawn.camp && !m.aggro && m !== this.target && this.monsters.filter(o=>o.spawn.camp===m.spawn.camp && o.aggro && !o.dying).length >= 2;
      const sees = !crowded && inside(p.x,p.y) && !p.dead && (d <= m.def.sight || (m.aggro && d <= m.def.sight + 8));
      if (sees) {
        m.aggro = true;
        if (d <= 1) {
          this.faceTo(m, p.x, p.y);
          if (this.now >= m.nextAtk && !moving) this.monsterAttack(m);
        } else if (!moving && this.now >= m.nextMove) {
          const path = this.world.findPath(m.x, m.y, p.x, p.y, 16, (x, y) => !inside(x,y) || this.occupied(x, y, m), 1);
          if (path && path.length) {
            const n = path[0];
            this.faceTo(m, n.x, n.y);
            this.startStep(m, n.x, n.y, m.def.moveMs);
          } else {
            m.nextMove = this.now + 500;
          }
        }
      } else {
        m.aggro = false;
        if (!moving && this.now >= m.wanderAt) {
          m.wanderAt = this.now + 1800 + Math.random() * 3500;
          const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const [dx, dy] = dirs[(Math.random() * 4) | 0];
          const nx = m.x + dx;
          const ny = m.y + dy;
          if (inside(nx,ny) && dist({ x: nx, y: ny }, m.home) <= 4 && this.world.isWalkable(nx, ny) && !this.occupied(nx, ny, m)) {
            this.faceTo(m, nx, ny);
            this.startStep(m, nx, ny, m.def.moveMs * 1.4);
          }
        }
      }
    }
  }

  private monsterAttack(m: Monster) {
    m.nextAtk = this.now + m.def.atkMs;
    m.atkUntil = this.now + 260;
    if (this.now < this.p.invulnUntil) {
      this.text(this.p.x + 0.5, this.p.y, "Esquivou!", "#9fe8ff");
      return;
    }
    if ((this.mods.dodge ?? 0) > 0 && Math.random() < (this.mods.dodge ?? 0)) {
      this.text(this.p.x + 0.5, this.p.y, "Esquivou!", "#9fe8ff");
      return;
    }
    const dfx = this.dj.fx;
    if (this.djActive && dfx.dodgeA && Math.random() < dfx.dodgeA + (dfx.dodgeAR ?? 0) * this.djStage) {
      this.text(this.p.x + 0.5, this.p.y, "Previsto!", this.dj.color);
      this.burst(this.p.x + 0.5, this.p.y + 0.5, this.dj.color, 8, 2.4, true, 2);
      return;
    }
    const dmg = Math.max(1, Math.round(m.def.atk * (m.elite ? 1.4 : 1) * (0.8 + Math.random() * 0.4)));
    this.hurtPlayer(dmg, m.def.name);
  }

  private hurtPlayer(dmgRaw: number, from: string) {
    const s = this.save;
    const dmg = Math.max(1, Math.round(dmgRaw * (1 - (this.mods.dr ?? 0))));
    s.hp = Math.max(0, s.hp - dmg);
    this.p.lastCombat = this.now;
    this.playPlayerAnimation("damage", 300);
    this.text(this.p.x + 0.5, this.p.y, `-${dmg}`, "#ff5a5a");
    this.burst(this.p.x + 0.5, this.p.y + 0.4, "#ff4040", 6, 2, false, 2);
    this.shake = Math.min(1, this.shake + 0.35);
    this.sfx("hurt");
    if (s.hp <= 0) this.die(from);
  }

  private die(from: string) {
    const p = this.p;
    p.dead = true;
    p.deadAt = this.now;
    this.playPlayerAnimation("death", 900);
    p.path = [];
    this.target = null;
    this.autoHunt = false;
    this.log(`Você foi derrotado por ${from}. Sem penalidade: retornando à praça.`, "danger");
    this.sfx("die");
    this.emit({ t: "death" });
  }

  respawn() {
    const p = this.p;
    const spot = this.world.nearestWalkable(this.world.plaza.x, this.world.plaza.y + 2, 10, true) ?? this.world.plaza;
    p.x = p.fx = spot.x;
    p.y = p.fy = spot.y;
    p.dead = false;
    p.visualAction = null;
    p.visualUntil = 0;
    p.visualStarted = this.now;
    p.invulnUntil = this.now + 2500;
    this.save.hp = this.stats.hpMax;
    this.save.chakra = this.stats.chakraMax;
    for (const m of this.monsters) m.aggro = false;
    this.poof(spot.x + 0.5, spot.y + 0.5);
    this.emit({ t: "respawn" });
    this.log("Você voltou à Praça de Konoha.", "system");
  }

  // ------------------------------------------------------------------ projéteis
  private updateProjs(dt: number) {
    if (!this.projs.length) return;
    const keep: Proj[] = [];
    for (const pr of this.projs) {
      if (pr.target && pr.target.dying === 0) {
        const rp = this.renderPos(pr.target);
        pr.tx = rp.x + 0.5;
        pr.ty = rp.y + 0.5;
      }
      const dx = pr.tx - pr.x;
      const dy = pr.ty - pr.y;
      const d = Math.hypot(dx, dy);
      const step = (pr.speed * dt) / 1000;
      pr.rot += dt * 0.03;
      // rastro
      if (pr.kind !== "kunai" || Math.random() < 0.4) {
        this.fx.push({ k: "p", x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6, t0: this.now, dur: 260, color: Math.random() < 0.5 ? pr.color : pr.color2, size: pr.kind === "fusion" ? 4 : 2.4, glow: pr.kind !== "kunai" });
      }
      if (d <= step || d < 0.08) {
        pr.onHit();
      } else {
        pr.x += (dx / d) * step;
        pr.y += (dy / d) * step;
        keep.push(pr);
      }
    }
    this.projs = keep;
  }

  private launch(kind: ProjKind, target: Monster | null, tx: number, ty: number, speed: number, color: string, color2: string, onHit: () => void) {
    const rp = this.renderPos(this.p);
    this.projs.push({ kind, x: rp.x + 0.5, y: rp.y + 0.3, tx, ty, speed, target, color, color2, rot: 0, onHit, born: this.now });
  }

  // ------------------------------------------------------------------ combate
  private dmgRoll(mult: number): { n: number; crit: boolean } {
    const fx = this.dj.fx;
    const cc = 0.08 + (fx.critP ?? 0) + (fx.critPR ?? 0) * this.djStage + (this.djActive ? fx.critA ?? 0 : 0) + (this.mods.critP ?? 0);
    const crit = Math.random() < cc;
    const n = Math.max(1, Math.round(this.stats.atk * mult * (0.9 + Math.random() * 0.2) * (crit ? 1.6 : 1)));
    return { n, crit };
  }

  hitMonster(m: Monster, mult: number, color = "#ffffff") {
    if (m.dying) return;
    const { n, crit } = this.dmgRoll(mult);
    m.hp -= n;
    m.flashUntil = this.now + 120;
    m.aggro = true;
    this.p.lastCombat = this.now;
    const rp = this.renderPos(m);
    this.text(rp.x + 0.5, rp.y - 0.2, crit ? `${n}!` : `${n}`, crit ? "#ffe14a" : color, crit);
    this.burst(rp.x + 0.5, rp.y + 0.5, crit ? "#ffe14a" : "#ffffff", crit ? 8 : 4, 2, false, 2);
    this.sfx("hit");
    if (!this.target) this.target = m;
    if (this.djActive) {
      const hfx = this.dj.fx;
      if (hfx.stunHit && m.hp > 0 && Math.random() < hfx.stunHit) {
        m.stunUntil = Math.max(m.stunUntil, this.now + 800);
        this.text(rp.x + 0.5, rp.y - 0.7, "Selado!", this.dj.color);
      }
      if (hfx.lifesteal) this.save.hp = Math.min(this.stats.hpMax, this.save.hp + n * hfx.lifesteal);
      if (hfx.chakraDrain) this.save.chakra = Math.min(this.stats.chakraMax, this.save.chakra + hfx.chakraDrain);
    }
    if (m.hp <= 0) this.killMonster(m);
  }

  private killMonster(m: Monster) {
    m.dying = this.now;
    m.hp = 0;
    m.spawn.alive = false;
    m.spawn.respawnAt = this.now + (m.spawn.camp ? 4200 + Math.random()*1800 : 6500 + Math.random()*3500);
    const rp = this.renderPos(m);
    this.poof(rp.x + 0.5, rp.y + 0.5);
    const s = this.save;
    s.kills++;
    const ryo = (m.def.ryo[0] + Math.floor(Math.random() * (m.def.ryo[1] - m.def.ryo[0] + 1))) * (m.elite ? 3 : 1);
    s.ryo += ryo;
    this.text(rp.x + 0.5, rp.y - 0.6, `+${ryo} ryo`, "#ffd75a");
    const xp = Math.round(m.def.xp * (m.elite ? 3 : 1));
    this.log(
      `${m.elite ? "★ ELITE " : ""}${m.def.name} derrotado. +${xp} XP, +${ryo} ryo.`,
      m.elite ? "loot" : "combat",
    );
    if (m.elite) {
      this.toast("Elite derrotado!", "Recompensa rara garantida", "loot");
      this.rollEtapaDrop(true);
      if (Math.random() < 0.5) this.rollEtapaDrop(true);
      this.burst(rp.x + 0.5, rp.y + 0.5, "#ffd75a", 24, 4);
      this.flash = 0.3;
    }
    this.gainXp(xp);
    if (Math.random() < 0.07) {
      const cons = this.drops.pool.filter((it) => it.group === "consumivel" && (it.rarity === "comum" || it.rarity === "incomum"));
      const it = cons[(Math.random() * cons.length) | 0];
      if (it) this.giveItem(it.itemId, it.rarity, 1);
    }
    if (this.target === m) this.target = null;
    // missão
    const mi = missionAt(s.run);
    if (mi.type === "kill" && mi.monsters?.includes(m.def.id)) {
      s.run.count++;
      if (s.run.count >= mi.need) this.completeMission();
      else this.log(`Missão: ${s.run.count}/${mi.need} abates.`, "quest");
    }
  }

  gainXp(n: number) {
    const s = this.save;
    n = Math.round(n * (1 + (DOJUTSUS[s.dojutsu ?? "nenhum"].fx.xpP ?? 0) + (this.mods.xpP ?? 0)));
    s.xp += n;
    let leveled = false;
    while (s.xp >= xpToNext(s.level)) {
      s.xp -= xpToNext(s.level);
      s.level++;
      leveled = true;
    }
    if (leveled) {
      this.recompute();
      s.hp = this.stats.hpMax;
      s.chakra = this.stats.chakraMax;
      this.toast(`Nível ${s.level}!`, "Vida, chakra e poder aumentaram.", "level");
      this.sfx("levelup");
      this.log(`Você alcançou o nível ${s.level}!`, "quest");
      const rp = this.renderPos(this.p);
      this.burst(rp.x + 0.5, rp.y + 0.5, "#ffe14a", 26, 4);
      this.fx.push({ k: "ring", x: rp.x + 0.5, y: rp.y + 0.7, r: 2.2, color: "#ffe14a", t0: this.now, dur: 800 });
    }
  }

  completeMission() {
    this.playPlayerAnimation("victory", 1050);
    const s = this.save;
    const run = s.run;
    const t = s.tree;
    const sagaIdx = run.sagaIndex;
    t.etapas++;
    run.count = 0;
    run.missionIndex++;
    const ryo = 40 + 18 * sagaIdx;
    s.ryo += ryo;
    this.sfx("quest");
    this.toast("Etapa concluída", `+1 ponto shuriken • +${ryo} ryo`, "quest");
    this.log(`Etapa concluída! +1 ponto shuriken, +${ryo} ryo.`, "quest");
    this.gainXp(60 + 25 * sagaIdx);
    this.rollEtapaDrop();
    if (run.missionIndex >= TUNE.MISSIONS_PER_SAGA) {
      const name = SAGA_NAMES[sagaIdx % SAGA_NAMES.length];
      run.missionIndex = 0;
      run.sagaIndex++;
      t.sagas++;
      s.ryo += 150 + 60 * sagaIdx;
      this.toast("Saga concluída", `${name} • +2 pontos shuriken`, "saga");
      this.save.story = Array.from(new Set([...(this.save.story ?? []), sagaIdx]));
      this.emit({ t: "story", chapter: sagaIdx });
      this.log(`${name} concluída! +2 pontos shuriken.`, "quest");
      this.gainXp(200 + 100 * sagaIdx);
      if (t.sagas % TUNE.SAGAS_PER_RANK === 0) {
        const next = RANKS[rankIndex(s.rank) + 1];
        if (next) {
          const oldStage = this.djStage;
          s.rank = next;
          t.ranks++;
          this.recompute();
          s.hp = this.stats.hpMax;
          s.chakra = this.stats.chakraMax;
          this.toast(`Novo rank: ${RANK_LABEL[next]}`, "Seu uniforme mudou. +2 pontos shuriken.", "rank");
          this.log(`Você foi promovido a ${RANK_LABEL[next]}!`, "quest");
          if (this.djStage > oldStage && s.dojutsu && s.dojutsu !== "nenhum") {
            const dj = DOJUTSUS[s.dojutsu];
            this.toast(dj.stages[this.djStage], `Seu ${dj.name} evoluiu!`, "rank");
            this.log(`Seu ${dj.name} despertou um novo estágio: ${dj.stages[this.djStage]}.`, "quest");
          }
          this.sfx("rank");
          this.emit({ t: "look" });
        }
      }
    }
  }

  private rollEtapaDrop(elite = false) {
    const d = this.drops;
    if (!elite && Math.random() > d.rules.itemChancePerEtapa * (1 + (this.mods.dropP ?? 0))) return;
    const et = this.save.tree.etapas;
    const faixa = d.faixas.find((f) => et >= f.etapaMin && (f.etapaMax == null || et <= f.etapaMax)) ?? d.faixas[d.faixas.length - 1];
    const w = { ...d.rarityWeightsByFaixa[faixa.id] } as Record<Rarity, number>;
    const ri = rankIndex(this.save.rank);
    let added = 0;
    for (const r of RARITIES) {
      const per = d.rankBonus.perRank[r] ?? 0;
      const add = Math.min(per * ri, Math.max(0, d.rankBonus.maxTotalBonus - added));
      w[r] += add;
      added += add;
    }
    if (elite) {
      w.comum = 0;
      w.raro *= 2;
      w.epico *= 2.5;
      w.lendario *= 3;
    }
    let pick: PoolItem | undefined;
    for (let tries = 0; tries < 4 && !pick; tries++) {
      const total = RARITIES.reduce((a, r) => a + w[r], 0);
      let roll = Math.random() * total;
      let rarity: Rarity = "comum";
      for (const r of RARITIES) {
        roll -= w[r];
        if (roll <= 0) {
          rarity = r;
          break;
        }
      }
      const cand = d.pool.filter((it) => faixa.grupos.includes(it.group) && it.rarity === rarity && it.etapaMin <= et);
      if (cand.length) pick = cand[(Math.random() * cand.length) | 0];
    }
    if (!pick) pick = d.pool.find((it) => it.group === "consumivel" && it.rarity === "comum");
    if (pick) this.giveItem(pick.itemId, pick.rarity, 1, true);
  }

  // ------------------------------------------------------------------ habilidades
  cdRemaining(i: number): number {
    return Math.max(0, this.cdEnd[i] - this.now);
  }
  private setCd(i: number, msRaw: number) {
    const ms = i === 0 ? msRaw : Math.round(msRaw * (1 - (this.mods.cdr ?? 0)));
    this.cdEnd[i] = this.now + ms;
    this.cdMax[i] = ms;
    this.gcdUntil = this.now + 380;
  }
  private findTarget(range: number): Monster | null {
    const t = this.target;
    if (t && !t.dying && dist(t, this.p) <= range) return t;
    let best: Monster | null = null;
    let bd = 99;
    for (const m of this.monsters) {
      if (m.dying) continue;
      const d = dist(m, this.p);
      if (d <= range && d < bd) {
        bd = d;
        best = m;
      }
    }
    if (best) this.target = best;
    return best;
  }

  fusionAt(slot: number): Fusion | undefined {
    return fusionById(this.save.tree.equipped.ativa[slot - 3]);
  }
  slotCost(i: number): number {
    if (i >= 8) return EXTRA[i-8]?.cost ?? 0;
    if (i === 1 || i === 2) return 14;
    if (i === 3 || i === 4) {
      const f = this.fusionAt(i);
      return f ? Math.round(fusionCost(f) * (1 + (this.mods.fusionCost ?? 0))) : 36;
    }
    if (i === 5) return 10;
    if (i === 7) return this.dj.active.cost;
    return 0;
  }

  castSlot(i: number): boolean {
    const ok = this.castSlotInner(i);
    if (ok && i !== 6) this.casts++;
    return ok;
  }

  private castSlotInner(i: number): boolean {
    const s = this.save;
    const p = this.p;
    if (p.dead) return false;
    if (i === 6) return this.usePotion();
    if (this.now < this.gcdUntil && i !== 0) return false;
    if (this.now < this.cdEnd[i]) return false;
    const cost = this.slotCost(i);
    if (i >= 8) {
      const skill = EXTRA[i-8];
      if (!skill || s.chakra < cost) return false;
      const range = i === 9 ? 2 : 6;
      const nearby = this.monsters.filter(m => !m.dying && dist(m,p) <= range)
        .sort((a,b) => dist(a,p)-dist(b,p));
      const t = i === 8 ? this.findTarget(8) : null;
      if (i === 10 ? s.hp >= this.stats.hpMax : i === 8 ? !t : !nearby.length) {
        this.log(i === 10 ? "Vida cheia." : "Sem inimigos ao alcance.", "system");
        return false;
      }
      s.chakra -= cost;
      this.setCd(i, skill.cd);
      p.lastCombat = this.now;
      p.castUntil = this.now + 320;
      this.playPlayerAnimation((["skill10","skill11","buff","skill12"] as const)[i-8], 520);
      this.log(skill.name + "!", "combat");
      const x = p.x + .5, y = p.y + .5;
      if (i === 8 && t) {
        this.faceTo(p,t.x,t.y);
        this.launch("earth",t,t.x+.5,t.y+.5,12,"#cfaa72","#815334",()=>{
          if (t.dying || !this.monsters.includes(t)) return;
          this.fx.push({k:"spike",x:t.x+.5,y:t.y+.5,color:"#cfaa72",t0:this.now,dur:500});
          this.hitMonster(t,1.65);
        });
      } else if (i === 9) {
        this.explosion(x,y,"#b48aff","#8265ce",2,"fusion");
        for (const m of nearby) this.hitMonster(m,1.1);
      } else if (i === 10) {
        s.hp = Math.min(this.stats.hpMax,s.hp + Math.ceil(this.stats.hpMax*.2));
        this.fx.push({k:"ring",clip:"heal",x,y,r:1,color:"#77ffb0",t0:this.now,dur:640});
      } else {
        for (const m of nearby.slice(0,3)) {
          this.fx.push({k:"bolt",pts:[[x,y],[m.x+.5,m.y+.5]],color:"#96dcff",t0:this.now,dur:380});
          this.hitMonster(m,1.3);
        }
      }
      return true;
    }

    if (i === 0) {
      const t = this.findTarget(RANGE);
      if (!t) return false;
      this.faceTo(p, t.x, t.y);
      p.castUntil = this.now + 220;
      this.playPlayerAnimation("attack", 310);
      this.setCd(0, 850);
      this.gcdUntil = 0;
      this.sfx("kunai");
      const rp = this.renderPos(t);
      this.launch("kunai", t, rp.x + 0.5, rp.y + 0.5, 15, "#d8dde8", "#8a93a6", () => {
        if (!t.dying) this.hitMonster(t, 1);
      });
      return true;
    }

    if (i === 1 || i === 2) {
      const el = s.hotbar[i - 1];
      const mast = s.tree.mastery[el];
      if (mast < 1) {
        this.log(`${ELEMENT_LABEL[el]} ainda não foi aprendido (Árvore Shuriken, T).`, "system");
        return false;
      }
      if (s.chakra < cost) {
        this.log("Chakra insuficiente.", "system");
        return false;
      }
      const mult = (2.2 + 0.5 * (mast - 1)) * (1 + (this.mods.el?.[el] ?? 0));
      return this.castElement(i, el, mult, cost);
    }

    if (i === 3 || i === 4) {
      const f = this.fusionAt(i);
      if (!f) {
        this.log("Nenhuma fusão equipada. Abra a Árvore Shuriken (T).", "system");
        return false;
      }
      if (s.chakra < cost) {
        this.log("Chakra insuficiente.", "system");
        return false;
      }
      return this.castFusion(i, f, cost);
    }

    if (i === 5) {
      if (s.chakra < cost) {
        this.log("Chakra insuficiente.", "system");
        return false;
      }
      return this.castKawarimi(cost);
    }
    if (i === 7) return this.castDojutsu(cost);
    return false;
  }

  private castElement(slot: number, el: Element, mult: number, cost: number): boolean {
    const s = this.save;
    const p = this.p;
    const needsTarget = el !== "vento";
    const t = this.findTarget(8);
    if (needsTarget && !t) {
      if (!this.autoHunt) this.log("Selecione um alvo (clique ou Tab).", "system");
      return false;
    }
    s.chakra -= cost;
    this.setCd(slot, 3200);
    p.castUntil = this.now + 380;
    this.playPlayerAnimation(`skill${ELEMENTS.indexOf(el) + 1}` as PlayerAnimation, 520);
    p.lastCombat = this.now;
    const col = ELEMENT_COLOR[el];
    if (t) this.faceTo(p, t.x, t.y);
    const prp = this.renderPos(p);
    this.log(`${ELEMENT_JUTSU[el].name}!`, "combat");

    if (el === "fogo" && t) {
      this.sfx("fire");
      const rp = this.renderPos(t);
      this.launch("fire", t, rp.x + 0.5, rp.y + 0.5, 11, "#ffb030", "#ff4a1a", () => {
        const c = this.renderPos(t);
        this.explosion(c.x + 0.5, c.y + 0.5, "#ff7a2a", "#ffd060", 1.4, "fire");
        for (const m of [...this.monsters]) {
          if (m.dying) continue;
          const d = dist(m, t);
          if (m === t) this.hitMonster(m, mult, "#ffb060");
          else if (d <= 1) this.hitMonster(m, mult * 0.6, "#ffb060");
        }
      });
    } else if (el === "agua" && t) {
      this.sfx("water");
      const rp = this.renderPos(t);
      this.launch("water", t, rp.x + 0.5, rp.y + 0.5, 13, "#8fd0ff", "#3a8aff", () => {
        const c = this.renderPos(t);
        this.explosion(c.x + 0.5, c.y + 0.5, "#4aa0ff", "#d8f0ff", 1, "water");
        if (!t.dying) this.hitMonster(t, mult * 1.2, "#9fd8ff");
      });
    } else if (el === "vento") {
      this.sfx("wind");
      if (t) this.faceTo(p, t.x, t.y);
      const dvec: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
      const [fx, fy] = dvec[p.dir];
      this.fx.push({ k: "slash", x: prp.x + 0.5 + fx * 1.4, y: prp.y + 0.5 + fy * 1.4, dir: p.dir, color: col, t0: this.now, dur: 520 });
      for (let k = 1; k <= 5; k++) this.burst(prp.x + 0.5 + fx * k, prp.y + 0.5 + fy * k, "#c8fff0", 3, 1.2, true, 2);
      for (const m of [...this.monsters]) {
        if (m.dying) continue;
        const rx = m.x - p.x;
        const ry = m.y - p.y;
        const along = rx * fx + ry * fy;
        const lat = Math.abs(rx * fy - ry * fx);
        if (along >= 1 && along <= 5 && lat <= 1) this.hitMonster(m, mult * 0.95, "#c8fff0");
      }
    } else if (el === "terra" && t) {
      this.sfx("earth");
      const cells: [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [cx, cy] of cells) {
        const tx = t.x + cx;
        const ty = t.y + cy;
        if (!this.world.isWalkable(tx, ty)) continue;
        this.fx.push({ k: "spike", x: tx + 0.5, y: ty + 0.5, color: "#b08a50", t0: this.now + (cx || cy ? 120 : 0), dur: 700 });
        this.burst(tx + 0.5, ty + 0.5, "#8a6a3a", 5, 1.6, false, 3);
        const m = this.monsterAt(tx, ty);
        if (m) {
          this.hitMonster(m, cx || cy ? mult * 0.7 : mult, "#e8c890");
          m.stunUntil = this.now + 1500;
        }
      }
      this.shake = Math.min(1, this.shake + 0.4);
    } else if (el === "raio" && t) {
      this.sfx("lightning");
      const rp = this.renderPos(t);
      this.bolt(prp.x + 0.5, prp.y + 0.2, rp.x + 0.5, rp.y + 0.4, "#fff29a");
      this.hitMonster(t, mult * 1.1, "#fff29a");
      let chain: Monster | null = null;
      let bd = 4;
      for (const m of this.monsters) {
        if (m.dying || m === t) continue;
        const d = dist(m, t);
        if (d < bd) {
          bd = d;
          chain = m;
        }
      }
      if (chain) {
        const cp = this.renderPos(chain);
        this.bolt(rp.x + 0.5, rp.y + 0.4, cp.x + 0.5, cp.y + 0.4, "#fff29a");
        this.hitMonster(chain, mult * 0.55, "#fff29a");
      }
      this.flash = Math.max(this.flash, 0.35);
    } else if (el === "yin" && t) {
      this.sfx("fusion");
      const rp = this.renderPos(t);
      this.launch("fusion", t, rp.x + 0.5, rp.y + 0.5, 11, "#d8b8ff", "#2a0a40", () => {
        const c = this.renderPos(t);
        this.explosion(c.x + 0.5, c.y + 0.5, "#a070ff", "#1a0a2a", 1.5, "yin");
        for (const m of [...this.monsters]) {
          if (m.dying) continue;
          const d = dist(m, t);
          if (d > 1) continue;
          this.hitMonster(m, m === t ? mult * 1.1 : mult * 0.6, "#c8a0ff");
          m.stunUntil = Math.max(m.stunUntil, this.now + 1100);
        }
      });
    } else if (el === "yang" && t) {
      this.sfx("lightning");
      const rp = this.renderPos(t);
      this.bolt(prp.x + 0.5, prp.y + 0.2, rp.x + 0.5, rp.y + 0.4, "#fff6c0");
      this.hitMonster(t, mult * 1.0, "#fff0a0");
      const heal = Math.round(this.stats.hpMax * (0.1 + 0.02 * (s.tree.mastery.yang ?? 1)) * (1 + (this.mods.healP ?? 0)));
      s.hp = Math.min(this.stats.hpMax, s.hp + heal);
      this.text(prp.x + 0.5, prp.y - 0.3, `+${heal}`, "#6fdc7a");
      this.fx.push({ k: "ring", clip: "heal", x: prp.x + 0.5, y: prp.y + 0.4, r: 0.75, color: "#ffe9a0", t0: this.now, dur: 550 });
      this.burst(prp.x + 0.5, prp.y + 0.4, "#ffe9a0", 12, 2.2);
      this.flash = Math.max(this.flash, 0.25);
    }
    return true;
  }

  private castFusion(slot: number, f: Fusion, cost: number): boolean {
    const s = this.save;
    const p = this.p;
    const t = this.findTarget(8);
    let cx: number;
    let cy: number;
    if (t) {
      cx = t.x;
      cy = t.y;
      this.faceTo(p, t.x, t.y);
    } else {
      const dvec: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
      cx = p.x + dvec[p.dir][0] * 4;
      cy = p.y + dvec[p.dir][1] * 4;
    }
    s.chakra -= cost;
    const big = f.tier === 3;
    this.setCd(slot, big ? 14000 : 9000);
    p.castUntil = this.now + 500;
    this.playPlayerAnimation(slot === 3 ? "skill8" : "skill9", big ? 760 : 620);
    p.lastCombat = this.now;
    this.log(`${f.name}: ${f.jutsu}!`, "combat");
    this.sfx("fusion");
    const els = fusionElements(f);
    const mastery = els.reduce((acc, e) => acc + s.tree.mastery[e], 0) / els.length;
    const mult = ((big ? 6.5 : 4) + 0.4 * mastery) * (1 + (this.mods.fusionP ?? 0));
    const R = big ? 3 : 2;
    this.launch("fusion", t, cx + 0.5, cy + 0.5, 12, f.color, f.color2, () => {
      this.explosion(cx + 0.5, cy + 0.5, f.color2, f.color, big ? 4.5 : 3, "fusion");
      this.flash = Math.max(this.flash, big ? 0.85 : 0.5);
      this.shake = Math.min(1, this.shake + 0.6);
      this.sfx("hit");
      for (const m of [...this.monsters]) {
        if (m.dying) continue;
        const d = Math.max(Math.abs(m.x - cx), Math.abs(m.y - cy));
        if (d <= R) {
          this.hitMonster(m, d === 0 ? mult * 1.2 : mult * 0.8, f.color);
          if (d <= R - 1) m.stunUntil = this.now + (big ? 1500 : 900);
        }
      }
    });
    return true;
  }

  private castDojutsu(cost: number): boolean {
    const s = this.save;
    const p = this.p;
    const dj = this.dj;
    const fx = dj.fx;
    const st = this.djStage;
    if (s.chakra < cost) {
      this.log("Chakra insuficiente.", "system");
      return false;
    }
    s.chakra -= cost;
    this.setCd(7, dj.active.cd * 1000);
    const rp = this.renderPos(p);
    p.castUntil = this.now + 400;
    if (fx.chakraBackA) {
      this.playPlayerAnimation("skill12", 620);
      const gain = Math.round(this.stats.chakraMax * fx.chakraBackA);
      s.chakra = Math.min(this.stats.chakraMax, s.chakra + gain);
      this.text(rp.x + 0.5, rp.y - 0.3, `+${gain} chakra`, "#7aa8ff");
      this.burst(rp.x + 0.5, rp.y + 0.5, "#7ab0ff", 14, 2.4);
      this.sfx("potion");
      this.log(`${dj.active.name}: você controla a respiração e recupera chakra.`, "combat");
      return true;
    }
    this.djUntil = this.now + (dj.active.dur + 3 * st + (this.mods.djDur ?? 0)) * 1000;
    this.playPlayerAnimation("skill10", 700);
    this.fx.push({ k: "ring", x: rp.x + 0.5, y: rp.y + 0.7, r: fx.blastR ?? 5, color: dj.color, t0: this.now, dur: 900 });
    this.burst(rp.x + 0.5, rp.y + 0.4, dj.color, 22, 3.2);
    this.flash = Math.max(this.flash, 0.3);
    this.sfx("fusion");
    this.toast(dj.stages[st], `${dj.active.name} ativado`, "info");
    this.log(`${dj.active.name} ativado!`, "combat");
    if (fx.healA) {
      const heal = Math.round(this.stats.hpMax * fx.healA * (1 + (this.mods.healP ?? 0)));
      s.hp = Math.min(this.stats.hpMax, s.hp + heal);
      this.text(rp.x + 0.5, rp.y - 0.4, `+${heal}`, "#6fdc7a");
    }
    if (fx.genjutsu) {
      for (const m of this.monsters) {
        if (m.dying || dist(m, p) > 6) continue;
        m.stunUntil = Math.max(m.stunUntil, this.now + (fx.genjutsu + 0.3 * st) * 1000);
        const mp = this.renderPos(m);
        this.text(mp.x + 0.5, mp.y - 0.4, "Genjutsu!", dj.color);
      }
    }
    if (fx.blastR) {
      this.shake = Math.min(1, this.shake + 0.35);
      for (const m of [...this.monsters]) {
        if (m.dying || dist(m, p) > fx.blastR) continue;
        this.hitMonster(m, (fx.blastMult ?? 2) + 0.3 * st, dj.color);
        m.stunUntil = Math.max(m.stunUntil, this.now + (fx.blastStun ?? 0.6) * 1000);
      }
    }
    return true;
  }

  private castKawarimi(cost: number): boolean {
    const s = this.save;
    const p = this.p;
    s.chakra -= cost;
    this.setCd(5, 12000);
    this.playPlayerAnimation("skill11", 420);
    this.sfx("kawarimi");
    const rp = this.renderPos(p);
    this.fx.push({ k: "log", x: rp.x + 0.5, y: rp.y + 0.5, t0: this.now, dur: 2600 });
    this.poof(rp.x + 0.5, rp.y + 0.5);
    // procura o tile andável mais distante do inimigo mais próximo (até 4 tiles)
    let foe: Monster | null = null;
    let bd = 99;
    for (const m of this.monsters) {
      if (m.dying) continue;
      const d = dist(m, p);
      if (d < bd) {
        bd = d;
        foe = m;
      }
    }
    let best = { x: p.x, y: p.y };
    let bs = -1;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (!this.world.isReach(nx, ny) || this.occupied(nx, ny, p)) continue;
        if (this.autoHunt && this.world.campAt(nx,ny)!==this.world.campAt(p.x,p.y)) continue;
        const dd = Math.max(Math.abs(dx), Math.abs(dy));
        if (dd < 3) continue;
        const sc = (foe ? dist({ x: nx, y: ny }, foe) : 0) * 2 + Math.random();
        if (sc > bs) {
          bs = sc;
          best = { x: nx, y: ny };
        }
      }
    }
    p.x = p.fx = best.x;
    p.y = p.fy = best.y;
    p.path = [];
    p.invulnUntil = this.now + 1400;
    this.poof(best.x + 0.5, best.y + 0.5);
    this.log("Kawarimi no Jutsu! Você trocou de lugar com um tronco.", "combat");
    for (const m of this.monsters) {
      if (!m.dying) m.nextAtk = Math.max(m.nextAtk, this.now + 900);
    }
    return true;
  }

  private explosion(x: number, y: number, c1: string, c2: string, r: number, clip: string) {
    this.burst(x, y, c1, 16 + Math.round(r * 8), 3.5 * Math.sqrt(r));
    this.burst(x, y, c2, 10 + Math.round(r * 6), 2.4 * Math.sqrt(r));
    this.fx.push({ k: "ring", clip, x, y, r: r + 0.6, color: c1, t0: this.now, dur: 500 });
    this.fx.push({ k: "ring", x, y, r: r * 0.6 + 0.3, color: c2, t0: this.now, dur: 350 });
  }

  private bolt(x1: number, y1: number, x2: number, y2: number, color: string) {
    const pts: [number, number][] = [[x1, y1]];
    const n = 7;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push([x1 + (x2 - x1) * t + (Math.random() - 0.5) * 0.5, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 0.5]);
    }
    pts.push([x2, y2]);
    this.fx.push({ k: "bolt", pts, color, t0: this.now, dur: 260 });
    this.burst(x2, y2, color, 10, 2.6);
  }

  // ------------------------------------------------------------------ itens
  addItem(itemId: number, rarity: Rarity, count: number): boolean {
    const inv = this.save.inventory;
    const max = this.drops.rules.maxStack;
    for (const st of inv) {
      if (st && st.itemId === itemId && st.rarity === rarity && st.count < max) {
        const add = Math.min(count, max - st.count);
        st.count += add;
        count -= add;
        if (count <= 0) return true;
      }
    }
    while (count > 0) {
      const idx = inv.findIndex((x) => x === null);
      if (idx < 0) return false;
      const add = Math.min(count, max);
      inv[idx] = { itemId, rarity, count: add };
      count -= add;
    }
    return true;
  }

  giveItem(itemId: number, rarity: Rarity, count: number, loud = false) {
    const info = this.items.get(itemId);
    const ok = this.addItem(itemId, rarity, count);
    const name = info?.name ?? `Item ${itemId}`;
    if (ok) {
      this.log(`Saque: ${name} x${count} (${RARITY_LABEL[rarity]}).`, "loot");
      this.sfx("pickup");
      if (loud || rarity !== "comum") this.toast(name, `Item ${RARITY_LABEL[rarity].toLowerCase()} obtido`, "loot");
    } else {
      this.log(`Mochila cheia! ${name} foi perdido.`, "danger");
    }
  }

  private usePotion(): boolean {
    const s = this.save;
    if (this.now < this.cdEnd[6]) return false;
    const needHp = s.hp / this.stats.hpMax < 0.75;
    const needCk = s.chakra / this.stats.chakraMax < 0.5;
    let pickIdx = -1;
    let bestScore = -1;
    s.inventory.forEach((st, idx) => {
      if (!st) return;
      const info = this.items.get(st.itemId);
      if (!info || info.group !== "consumivel") return;
      const e = consumableEffect(info.name, st.rarity);
      let score = 0;
      if (needHp && e.hp > 0) score += 2;
      if (needCk && e.chakra > 0) score += 2;
      if (score === 0) score = 0.5;
      score -= RARITIES.indexOf(st.rarity) * 0.1; // usa as mais fracas primeiro
      if (score > bestScore) {
        bestScore = score;
        pickIdx = idx;
      }
    });
    if (pickIdx < 0) {
      this.log("Você não tem consumíveis. Compre no Ichiraku!", "system");
      return false;
    }
    if (bestScore < 1 && !needHp && !needCk) {
      this.log("Vida e chakra já estão altos.", "system");
      return false;
    }
    this.useItem(pickIdx);
    this.cdEnd[6] = this.now + 1200;
    this.cdMax[6] = 1200;
    return true;
  }

  useItem(idx: number) {
    const s = this.save;
    const st = s.inventory[idx];
    if (!st || this.p.dead) return;
    const info = this.items.get(st.itemId);
    if (!info) return;
    const g = info.group;
    if (g === "consumivel") {
      const e0 = consumableEffect(info.name, st.rarity);
      const pk = 1 + (this.mods.potionP ?? 0);
      const e = { hp: Math.round(e0.hp * pk), chakra: Math.round(e0.chakra * pk) };
      if (s.hp >= this.stats.hpMax && s.chakra >= this.stats.chakraMax) {
        this.log("Vida e chakra já estão cheios.", "system");
        return;
      }
      s.hp = Math.min(this.stats.hpMax, s.hp + e.hp);
      s.chakra = Math.min(this.stats.chakraMax, s.chakra + e.chakra);
      this.consume(idx);
      this.playPlayerAnimation("skill12", 420);
      const rp = this.renderPos(this.p);
      if (e.hp) {
        this.text(rp.x + 0.5, rp.y - 0.2, `+${e.hp}`, "#6dff8a");
        this.burst(rp.x + 0.5, rp.y + 0.6, "#6dff8a", 10, 1.4);
      }
      if (e.chakra) {
        this.text(rp.x + 0.5, rp.y - 0.5, `+${e.chakra}`, "#6ab8ff");
        this.burst(rp.x + 0.5, rp.y + 0.6, "#6ab8ff", 10, 1.4);
      }
      this.sfx("potion");
      this.log(`Usou ${info.name}.`, "info");
    } else if (g === "jutsu") {
      const xp = 90 * (RARITIES.indexOf(st.rarity) + 1);
      this.consume(idx);
      this.log(`Você estudou ${info.name}: +${xp} XP.`, "quest");
      this.sfx("pickup");
      this.gainXp(xp);
    } else if (g === "arma" || g === "armadura" || g === "acessorio") {
      this.equip(idx);
    } else {
      this.log(`${info.name} não tem uso direto. Venda no Ichiraku.`, "system");
    }
  }

  private consume(idx: number) {
    const st = this.save.inventory[idx];
    if (!st) return;
    st.count--;
    if (st.count <= 0) this.save.inventory[idx] = null;
  }

  equip(idx: number) {
    const s = this.save;
    const st = s.inventory[idx];
    if (!st) return;
    const info = this.items.get(st.itemId);
    if (!info || !["arma", "armadura", "acessorio"].includes(info.group)) return;
    const slot = info.group as EquipSlot;
    const old = s.equipment[slot];
    s.equipment[slot] = { itemId: st.itemId, rarity: st.rarity, count: 1 };
    this.consume(idx);
    if (old) this.addItem(old.itemId, old.rarity, 1);
    this.recompute();
    s.hp = Math.min(s.hp, this.stats.hpMax);
    this.log(`Equipou ${info.name} (${RARITY_LABEL[st.rarity]}).`, "info");
    this.sfx("click");
  }

  unequip(slot: EquipSlot) {
    const it = this.save.equipment[slot];
    if (!it) return;
    if (!this.addItem(it.itemId, it.rarity, 1)) {
      this.log("Mochila cheia.", "danger");
      return;
    }
    delete this.save.equipment[slot];
    this.recompute();
    this.save.hp = Math.min(this.save.hp, this.stats.hpMax);
    this.sfx("click");
  }

  discard(idx: number) {
    const st = this.save.inventory[idx];
    if (!st) return;
    this.save.inventory[idx] = null;
    this.log("Item descartado.", "system");
  }

  sellPrice(st: InvStack): number {
    const info = this.items.get(st.itemId);
    return Math.max(1, Math.floor(itemBasePrice(info?.group ?? "material", st.rarity) * 0.4));
  }
  sell(idx: number) {
    const st = this.save.inventory[idx];
    if (!st) return;
    const info = this.items.get(st.itemId);
    const total = this.sellPrice(st) * st.count;
    this.save.ryo += total;
    this.save.inventory[idx] = null;
    this.log(`Vendeu ${info?.name ?? "item"} x${st.count} por ${total} ryo.`, "loot");
    this.sfx("pickup");
  }
  buy(stockIdx: number) {
    const it = SHOP_STOCK[stockIdx];
    if (!it) return;
    const info = this.items.get(it.itemId);
    if (this.save.ryo < it.price) {
      this.log("Ryo insuficiente.", "danger");
      return;
    }
    if (!this.addItem(it.itemId, it.rarity, 1)) {
      this.log("Mochila cheia.", "danger");
      return;
    }
    this.save.ryo -= it.price;
    this.log(`Comprou ${info?.name ?? "item"} por ${it.price} ryo.`, "loot");
    this.sfx("pickup");
  }

  // ------------------------------------------------------------------ árvore shuriken
  // ------------------------------------------------------------------ árvore de nós
  private ensureTree() {
    const t = this.save.tree;
    if (!t.nodes) t.nodes = nodesFromMastery(t.mastery);
    if (!t.nodes.includes("origin")) t.nodes.unshift("origin");
    const inn = this.dj.innate;
    if (inn && !t.fusions.includes(inn)) {
      t.fusions.push(inn);
      if (!t.equipped.ativa.includes(inn)) t.equipped.ativa.push(inn);
    }
  }
  isAllocated(id: string): boolean {
    return !!this.save.tree.nodes?.includes(id);
  }
  canAlloc(id: string): boolean {
    const n = TREE.byId.get(id);
    const t = this.save.tree;
    if (!n || n.kind === "origin" || !t.nodes || t.nodes.includes(id)) return false;
    if (pointsFree(t) < n.cost) return false;
    return n.neighbors.some((x) => t.nodes!.includes(x));
  }
  allocNode(id: string): boolean {
    if (!this.canAlloc(id)) return false;
    const n = TREE.byId.get(id)!;
    const t = this.save.tree;
    t.nodes!.push(id);
    t.spent += n.cost;
    if (n.kind === "mastery" && n.el) t.mastery[n.el] = Math.max(t.mastery[n.el], n.level ?? 1);
    this.recompute();
    this.save.hp = Math.min(this.save.hp, this.stats.hpMax);
    this.sfx(n.kind === "keystone" ? "rank" : "click");
    this.log(n.kind === "mastery" && n.el ? `${ELEMENT_LABEL[n.el]}: ${STAGE_LABEL[t.mastery[n.el]]}.` : `Nó adquirido: ${n.name}.`, "quest");
    return true;
  }
  upgradeMastery(el: Element): boolean {
    const t = this.save.tree;
    if (t.mastery[el] >= MASTERY_MAX) return false;
    return this.allocNode(`m:${el}:${t.mastery[el] + 1}`);
  }
  canUnlockFusion(f: Fusion): boolean {
    const t = this.save.tree;
    if (t.fusions.includes(f.id)) return false;
    if (!fusionElements(f).every((e) => t.mastery[e] >= MASTERY_MAX)) return false;
    if (f.tier === 3 && rankIndex(this.save.rank) < 2) return false;
    return pointsFree(t) >= fusionPoints(f);
  }
  unlockFusion(f: Fusion): boolean {
    if (!this.canUnlockFusion(f)) return false;
    const t = this.save.tree;
    t.fusions.push(f.id);
    t.spent += fusionPoints(f);
    const names = fusionElements(f).map((e) => ELEMENT_LABEL[e]).join(" + ");
    this.log(`${f.tier === 3 ? "Kekkei Tōta" : "Kekkei Genkai"} desbloqueado: ${f.name} (${f.jutsu}).`, "quest");
    this.toast(f.name, `${f.tier === 3 ? "Kekkei Tōta" : "Kekkei Genkai"} ${names} desbloqueado`, "saga");
    this.sfx("rank");
    return true;
  }
  equipFusion(id: string, kind: "ativa" | "passiva"): boolean {
    const t = this.save.tree;
    if (!t.fusions.includes(id)) return false;
    t.equipped.ativa = t.equipped.ativa.filter((x) => x !== id);
    t.equipped.passiva = t.equipped.passiva.filter((x) => x !== id);
    const list = t.equipped[kind];
    const cap = kind === "ativa" ? 2 : 1;
    if (list.length >= cap) list.shift();
    list.push(id);
    this.recompute();
    this.sfx("click");
    return true;
  }
  unequipFusion(id: string) {
    const t = this.save.tree;
    t.equipped.ativa = t.equipped.ativa.filter((x) => x !== id);
    t.equipped.passiva = t.equipped.passiva.filter((x) => x !== id);
    this.recompute();
  }
  setHotbarElement(slot: 0 | 1, el: Element) {
    if (this.save.tree.mastery[el] < 1) return;
    this.save.hotbar[slot] = el;
    this.sfx("click");
  }
  respec(): boolean {
    const s = this.save;
    if (s.ryo < RESPEC_COST) {
      this.log(`Redistribuir custa ${RESPEC_COST} ryo.`, "danger");
      return false;
    }
    s.ryo -= RESPEC_COST;
    const t = newTree(s.elements);
    t.etapas = s.tree.etapas;
    t.sagas = s.tree.sagas;
    t.ranks = s.tree.ranks;
    t.nodes = nodesFromMastery(t.mastery);
    s.tree = t;
    s.hotbar = [s.elements[0], s.elements[1]];
    this.ensureTree();
    this.recompute();
    this.log("Pontos shuriken redistribuídos.", "system");
    return true;
  }

  // ------------------------------------------------------------------ viagem rápida
  travel(id: string): boolean {
    const d = this.travelDests.find((x) => x.id === id);
    const p = this.p;
    if (!d || p.dead) return false;
    if (this.now - p.lastCombat < 4000) {
      this.log("Você não pode viajar em combate.", "danger");
      return false;
    }
    if (this.now < this.travelCdUntil) {
      this.log(`Viagem em recarga (${Math.ceil((this.travelCdUntil - this.now) / 1000)}s).`, "system");
      return false;
    }
    const spot = this.world.nearestWalkable(d.x, d.y, 8, true);
    if (!spot) return false;
    const rp = this.renderPos(p);
    this.poof(rp.x + 0.5, rp.y + 0.5);
    p.x = p.fx = spot.x;
    p.y = p.fy = spot.y;
    p.path = [];
    this.target = null;
    this.travelCdUntil = this.now + (id === "plaza" ? 4000 : 12000);
    this.poof(spot.x + 0.5, spot.y + 0.5);
    this.sfx("travel");
    this.travels++;
    this.log(`Viajou para: ${d.label}.`, "system");
    for (const m of this.monsters) m.aggro = false;
    return true;
  }

  // ------------------------------------------------------------------ caça automática
  get bot(): BotConfig {
    return { ...DEFAULT_BOT, ...(this.save.bot ?? {}) };
  }
  setBot(patch: Partial<BotConfig>) {
    this.save.bot = { ...(this.save.bot ?? {}), ...patch };
  }
  private hasConsumable(): boolean {
    return this.save.inventory.some((it) => it && this.items.get(it.itemId)?.group === "consumivel" && it.count > 0);
  }
  private autoHeal(): boolean {
    const s = this.save;
    const fx = this.dj.fx;
    if (fx.healA && this.dj.id !== "nenhum" && !this.djActive && this.now >= this.cdEnd[7] && this.now >= this.gcdUntil && s.chakra >= this.slotCost(7)) return this.castSlot(7);
    const slot = s.hotbar[0] === "yang" ? 1 : s.hotbar[1] === "yang" ? 2 : -1;
    if (slot > 0 && (s.tree.mastery.yang ?? 0) >= 1 && this.target && this.now >= this.cdEnd[slot] && this.now >= this.gcdUntil && s.chakra >= 14) return this.castSlot(slot);
    return false;
  }

  private autoThink() {
    const s = this.save;
    const p = this.p;
    const c = this.bot;
    const regionId = this.world.huntRegionAt(p.x, p.y);
    const hpPct = (s.hp / this.stats.hpMax) * 100;
    const ckPct = (s.chakra / this.stats.chakraMax) * 100;
    const nearCount = (r: number) =>
      this.monsters.filter(
        (m) => !m.dying && m.spawn.regionId === regionId && this.world.huntRegionAt(m.x, m.y) === regionId && dist(m, p) <= r,
      ).length;

    // ---- sobrevivência
    if (c.kawarimiHp && hpPct < c.kawarimiHp && nearCount(2) > 0 && this.now >= this.cdEnd[5] && s.chakra >= 10) {
      if (this.castSlot(5)) return;
    }
    if (c.potHp && hpPct < c.potHp) this.castSlot(6);
    else if (c.potCk && ckPct < c.potCk && this.now >= this.cdEnd[6]) this.castSlot(6);
    if (c.returnLow && hpPct < 30 && !this.hasConsumable() && this.world.isUrban(p.x, p.y) === false) {
      if (this.travel("plaza")) {
        this.autoHunt = false;
        this.log("Caça automática: sem poções e vida baixa — voltando à Praça.", "system");
        return;
      }
    }

    // ---- alvo: só monstros originados na região em que o jogador está agora
    const mi = this.mission;
    const wanted = mi.type === "kill" ? mi.monsters ?? [] : [];
    const camp=this.world.campAt(p.x,p.y);
    const R = c.range;
    const canReach = (m: Monster) => m.spawn.camp === camp && (dist(m,p)<=RANGE ||
      !!this.world.findPath(p.x,p.y,m.x,m.y,30,(x,y)=>this.occupied(x,y,p) ||
        this.world.campAt(x,y)!==camp || this.world.huntRegionAt(x,y)!==regionId,3));
    const targetInvalid =
      !this.target ||
      this.target.dying ||
      this.target.spawn.regionId !== regionId ||
      this.world.huntRegionAt(this.target.x, this.target.y) !== regionId ||
      (c.ignoreElite && this.target.elite) ||
      dist(this.target, p) > R + 2 || !canReach(this.target);
    if (targetInvalid) {
      this.target = null;
      let best: Monster | null = null;
      let bs = 1e9;
      for (const m of this.monsters) {
        if (m.dying || m.spawn.regionId !== regionId || this.world.huntRegionAt(m.x, m.y) !== regionId) continue;
        if (c.ignoreElite && m.elite) continue;
        const d = dist(m, p);
        if (d > R || !canReach(m)) continue;
        const isWanted = wanted.includes(m.def.id);
        let sc = d;
        if (c.prefer === "mission" && wanted.length && !isWanted) sc += 8;
        if (c.prefer === "elite" && m.elite) sc -= 12;
        if (c.prefer === "weak") sc = m.hp / 12 + d * 0.5 + (wanted.length && !isWanted ? 8 : 0);
        if (sc < bs) {
          bs = sc;
          best = m;
        }
      }
      this.target = best;
    }

    if (this.target) {
      if(camp) p.path=[];
      const t = this.target;
      const d = dist(t, p);
      if (c.healHp && hpPct < c.healHp) this.autoHeal();
      if (d <= 7) {
        const reserve = (c.reserveCk / 100) * this.stats.chakraMax;
        const groupN = this.monsters.filter(
          (m) => !m.dying && m.spawn.regionId === regionId && this.world.huntRegionAt(m.x, m.y) === regionId && dist(m, t) <= 2,
        ).length;
        const SLOT: Record<string, number> = { f1: 3, f2: 4, e1: 1, e2: 2 };
        for (const key of c.order) {
          const slot = SLOT[key];
          if (slot == null) continue;
          if (this.now < this.cdEnd[slot] || this.now < this.gcdUntil) continue;
          if (s.chakra - this.slotCost(slot) < reserve) continue;
          if (slot === 3 || slot === 4) {
            if (!this.fusionAt(slot) || c.fusion === "off") continue;
            if (c.fusion === "group" && !(groupN >= 2 || t.elite || d <= 2)) continue;
          } else if ((s.tree.mastery[s.hotbar[slot - 1]] ?? 0) < 1) continue;
          if (this.castSlot(slot)) break;
        }
        // dojutsu / linhagem
        if (this.now >= this.cdEnd[7] && this.now >= this.gcdUntil && !this.djActive) {
          if (this.dj.id === "nenhum") {
            if (ckPct < 25) this.castSlot(7);
          } else if (c.dojutsu !== "off" && s.chakra - this.slotCost(7) >= reserve * 0.5) {
            const ok = c.dojutsu === "always" || t.elite || (c.dojutsu === "group" && nearCount(4) >= 3);
            if (ok && (c.dojutsu !== "elite" || t.elite)) this.castSlot(7);
          }
        }
      }
      return;
    }

    // ---- sem alvos: procura pontos de respawn somente na região atual
    if (p.path.length || this.now < p.t0 + p.dur) return;
    if(camp) {
      const center=this.world.hunts.get(camp)!;
      const goals=this.world.spawns.filter(sp=>sp.camp===camp && sp.alive)
        .sort((a,b)=>dist(a,p)-dist(b,p));
      for(const goal of [...goals,center]) {
        const path=this.world.findPath(p.x,p.y,goal.x,goal.y,24,
          (x,y)=>this.occupied(x,y,p)||this.world.campAt(x,y)!==camp,2);
        if(path?.length){p.path=path.slice(0,4);break;}
      }
      return;
    }
    let best: SpawnPoint | null = null;
    let bs = 1e9;
    for (const sp of this.world.spawns) {
      if (sp.regionId !== regionId) continue;
      const d = dist(sp, p);
      if (d < 6 || d > 44) continue;
      const isWanted = wanted.includes(sp.type);
      let score = d;
      if (c.prefer === "mission" && wanted.length && !isWanted) score += 8;
      if (score < bs) {
        bs = score;
        best = sp;
      }
    }
    if (best) {
      const path = this.world.findPath(
        p.x,
        p.y,
        best.x,
        best.y,
        48,
        (x, y) => this.occupied(x, y, p) || this.world.huntRegionAt(x, y) !== regionId,
        3,
      );
      if (path && path.length) {
        p.path = path.slice(0, 20);
        return;
      }
    }
    if (this.now - this.autoNote > 8000) {
      this.autoNote = this.now;
      this.log(`Caça automática: nenhum monstro da região atual (${this.zone || "área"}) por perto. Aguarde o respawn local ou viaje manualmente para outra região.`, "system");
    }
  }

  // ------------------------------------------------------------------ persistência
  serialize(): SaveData {
    this.save.dayPhase = this.dayPhase;
    return JSON.parse(JSON.stringify(this.save)) as SaveData;
  }

  get hash(): (x: number, y: number, s?: number) => number {
    return hash2;
  }
}
