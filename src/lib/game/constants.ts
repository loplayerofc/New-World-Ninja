// Dados e regras do Narutibia (portados de shinobi-system.js / idle-engine.js / combat-core.js
// do repositório original, agora em TypeScript e com valores ajustados para jogo ativo).

export const RANKS = ["aluno", "genin", "chunin", "jounin"] as const;
export type Rank = (typeof RANKS)[number];
export const RANK_LABEL: Record<Rank, string> = { aluno: "Aluno", genin: "Genin", chunin: "Chunin", jounin: "Jounin" };
export const RANK_COLOR: Record<Rank, string> = { aluno: "#c9d1d9", genin: "#6fb7ff", chunin: "#7bd88f", jounin: "#ffb347" };

export const ELEMENTS = ["fogo", "agua", "vento", "terra", "raio"] as const;
export type Element = (typeof ELEMENTS)[number];
export const ELEMENT_LABEL: Record<Element, string> = { fogo: "Fogo", agua: "Água", vento: "Vento", terra: "Terra", raio: "Raio" };
export const ELEMENT_COLOR: Record<Element, string> = {
  fogo: "#ff6a2b",
  agua: "#3aa0ff",
  vento: "#8de8c0",
  terra: "#c49556",
  raio: "#ffe14a",
};
export const ELEMENT_KANJI: Record<Element, string> = { fogo: "火", agua: "水", vento: "風", terra: "土", raio: "雷" };
export const ELEMENT_JUTSU: Record<Element, { name: string; desc: string }> = {
  fogo: { name: "Katon: Goukakyuu", desc: "Grande bola de fogo que queima o alvo e quem estiver colado nele." },
  agua: { name: "Suiton: Suiryuudan", desc: "Dragão de água em alta pressão. Dano alto, perfura o alvo." },
  vento: { name: "Fuuton: Daitoppa", desc: "Rajada cortante que atinge todos em uma linha curta." },
  terra: { name: "Doton: Doryuudan", desc: "Lanças de pedra brotam sob o alvo e ao redor dele." },
  raio: { name: "Raiton: Gian", desc: "Relâmpago instantâneo. Nunca erra e atravessa defesas." },
};

export const STAGE_LABEL = ["Não aprendido", "Iniciante", "Intermediário", "Avançado", "Mestre"];
export const MASTERY_MAX = 4;

export interface Fusion {
  id: string;
  a: Element;
  b: Element;
  name: string;
  jutsu: string;
  color: string;
  color2: string;
}

const FUSION_NAMES: Record<string, [string, string, string, string]> = {
  "fogo+agua": ["Futton", "Névoa Fervente", "#ffd0a0", "#ff7a3a"],
  "fogo+vento": ["Shakuton", "Sol Escaldante", "#ffb060", "#ff4a2a"],
  "fogo+terra": ["Yōton", "Rio de Lava", "#ff7a2a", "#7a2a10"],
  "fogo+raio": ["Bakuton", "Nuvem Explosiva", "#fff2a0", "#ff5a2a"],
  "agua+vento": ["Hyōton", "Espinhos de Gelo", "#d8f6ff", "#6ac0ff"],
  "agua+terra": ["Mokuton", "Raízes Ancestrais", "#6ad07a", "#3a8040"],
  "agua+raio": ["Ranton", "Tempestade Rasgante", "#9ad0ff", "#fff29a"],
  "vento+terra": ["Jiton", "Ciclone Magnético", "#c8c8d8", "#6a6a90"],
  "vento+raio": ["Subaton", "Lâmina Relâmpago", "#b8ffe8", "#fff29a"],
  "terra+raio": ["Kōton", "Cristal Trovejante", "#e0b0ff", "#ffe14a"],
};

export const FUSIONS: Fusion[] = (() => {
  const out: Fusion[] = [];
  for (let i = 0; i < ELEMENTS.length; i++) {
    for (let j = i + 1; j < ELEMENTS.length; j++) {
      const id = `${ELEMENTS[i]}+${ELEMENTS[j]}`;
      const n = FUSION_NAMES[id];
      out.push({ id, a: ELEMENTS[i], b: ELEMENTS[j], name: n[0], jutsu: n[1], color: n[2], color2: n[3] });
    }
  }
  return out;
})();

export function fusionById(id: string | undefined): Fusion | undefined {
  return FUSIONS.find((f) => f.id === id);
}

export type VillageId = "konoha" | "suna" | "kiri" | "kumo" | "iwa";
export interface Village {
  id: VillageId;
  name: string;
  country: string;
  cloth: string; // cor da faixa
  accent: string;
  desc: string;
}
export const VILLAGES: Village[] = [
  { id: "konoha", name: "Konohagakure", country: "Vila da Folha", cloth: "#2a4a9a", accent: "#ff7a2a", desc: "A vila da Vontade do Fogo. Florestas, ramen e rivalidades eternas." },
  { id: "suna", name: "Sunagakure", country: "Vila da Areia", cloth: "#7a2a2a", accent: "#e0c070", desc: "Escondida no deserto. Ninjas de marionetes e vento seco." },
  { id: "kiri", name: "Kirigakure", country: "Vila da Névoa", cloth: "#2a6a7a", accent: "#8ad0e0", desc: "Terra de neblina, silêncio e lâminas rápidas." },
  { id: "kumo", name: "Kumogakure", country: "Vila da Nuvem", cloth: "#4a3a6a", accent: "#ffe14a", desc: "Entre os picos, onde o raio e o músculo falam mais alto." },
  { id: "iwa", name: "Iwagakure", country: "Vila da Pedra", cloth: "#6a4a2a", accent: "#c49556", desc: "Montanhas inabaláveis e jutsus de terra pesados." },
];
export function villageById(id: string): Village {
  return VILLAGES.find((v) => v.id === id) ?? VILLAGES[0];
}

export const HAIR_STYLES = [
  { id: "curto", label: "Curto" },
  { id: "espetado", label: "Espetado" },
  { id: "longo", label: "Longo" },
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number]["id"];
export const HAIR_COLORS = ["#2b1d12", "#6b3f1d", "#c9a24a", "#e8e8e8", "#7a1f1f", "#2f4f7a", "#111318", "#b94a36", "#f0c9a0", "#3f6b4f", "#6e7180", "#8b5ca8"];
export const EYE_COLORS = ["#2b1d12", "#2f4f7a", "#2f6b3a", "#5a2a7a", "#b02020", "#555555", "#d0b36b", "#9a3b32", "#8b9ca8", "#c58a42", "#17191f", "#77a9a3"];
export const SKIN_TONES = ["#f6d2b0", "#e8b98a", "#c98f5f", "#9a6a43", "#6b4429"];

export interface Look {
  village: VillageId;
  hair: HairStyle;
  hairColor: string;
  eyeColor: string;
  skin: string;
}

// ---------- Monstros ----------
export type MonsterId = "mouse" | "wolf" | "boxer" | "bandit" | "icewolf" | "samurai";
export interface MonsterDef {
  id: MonsterId;
  name: string;
  hp: number;
  atk: number;
  moveMs: number;
  atkMs: number;
  sight: number;
  xp: number;
  ryo: [number, number];
  kind: "mouse" | "wolf" | "humanoid";
  color: string;
}
export const MONSTERS: Record<MonsterId, MonsterDef> = {
  mouse: { id: "mouse", name: "Rato", hp: 28, atk: 5, moveMs: 360, atkMs: 1700, sight: 5, xp: 14, ryo: [2, 5], kind: "mouse", color: "#9c8f7a" },
  wolf: { id: "wolf", name: "Lobo", hp: 55, atk: 11, moveMs: 250, atkMs: 1500, sight: 8, xp: 30, ryo: [4, 9], kind: "wolf", color: "#7d8795" },
  boxer: { id: "boxer", name: "Boxeador", hp: 95, atk: 18, moveMs: 400, atkMs: 1500, sight: 7, xp: 55, ryo: [8, 16], kind: "humanoid", color: "#b5651d" },
  bandit: { id: "bandit", name: "Bandido Espadachim", hp: 120, atk: 24, moveMs: 360, atkMs: 1400, sight: 8, xp: 75, ryo: [12, 24], kind: "humanoid", color: "#6b4f3a" },
  icewolf: { id: "icewolf", name: "Lobo de Gelo", hp: 105, atk: 22, moveMs: 230, atkMs: 1400, sight: 8, xp: 70, ryo: [10, 20], kind: "wolf", color: "#8fc1e3" },
  samurai: { id: "samurai", name: "Samurai Renegado", hp: 210, atk: 34, moveMs: 380, atkMs: 1300, sight: 9, xp: 140, ryo: [25, 50], kind: "humanoid", color: "#a33b3b" },
};

// ---------- NPCs ----------
export interface NpcDef {
  id: string;
  name: string;
  title: string;
  dx: number;
  dy: number;
  lines: string[];
  shop?: boolean;
}
export const NPCS: NpcDef[] = [
  {
    id: "hokage",
    name: "Hokage",
    title: "Líder da Vila",
    dx: 0,
    dy: -9,
    lines: [
      "Seja bem-vindo, jovem shinobi. A Vontade do Fogo passa de geração em geração.",
      "Cada missão cumprida fortalece a vila. Continue firme e um dia você usará este chapéu.",
    ],
  },
  {
    id: "tsunade",
    name: "Tsunade",
    title: "Ninja Médica Lendária",
    dx: 7,
    dy: -3,
    lines: [
      "Hmpf. Mais um aprendiz querendo bancar o herói? Pelo menos tenha cuidado com o chakra.",
      "Descanse quando o corpo pedir. Um shinobi morto não protege ninguém.",
    ],
  },
  {
    id: "iruka",
    name: "Iruka",
    title: "Instrutor da Academia",
    dx: -7,
    dy: 2,
    lines: [
      "Lembre-se: um ninja que quebra as regras é lixo, mas quem abandona os amigos é pior que lixo.",
      "Treine os elementos na Árvore Shuriken (tecla T). Domine dois e as fusões se abrirão para você.",
    ],
  },
  {
    id: "kakashi",
    name: "Kakashi",
    title: "Ninja Copiador",
    dx: 5,
    dy: 7,
    lines: [
      "Yo. Desculpe o atraso, me perdi na estrada da vida.",
      "Mestre dois elementos e uma fusão nascerá. Os jutsus mais fortes vêm de combinar o que você já domina.",
    ],
  },
  {
    id: "anko",
    name: "Anko",
    title: "Instrutora Especial",
    dx: -6,
    dy: -5,
    lines: [
      "Ha! Você aguenta o tranco? Lá fora os bandidos não vão pegar leve.",
      "Dango é combustível de ninja. Se encontrar, guarde um para mim.",
    ],
  },
  {
    id: "teuchi",
    name: "Teuchi",
    title: "Ichiraku Ramen",
    dx: 9,
    dy: 4,
    shop: true,
    lines: [
      "Bem-vindo ao Ichiraku! Um ramen quente conserta qualquer dia ruim.",
      "Tenho comida, poções e bandagens. Também compro o que você não precisa mais.",
    ],
  },
];

// ---------- Missões (idle-engine.js) ----------
export const TUNE = { MISSIONS_PER_SAGA: 5, SAGAS_PER_RANK: 3, KILL_BASE: 4, KILL_STEP: 1, KILL_MAX: 15 };
export const SAGA_NAMES = ["Saga da Vila", "Saga da Floresta", "Saga do Vale", "Saga das Montanhas", "Saga do Templo"];
export const KILL_PAIRS: MonsterId[][] = [["mouse", "wolf"], ["boxer", "bandit"], ["icewolf", "samurai"]];
export const TALK_TARGETS = ["hokage", "tsunade", "iruka", "kakashi", "anko"];

export interface Run {
  sagaIndex: number;
  missionIndex: number;
  count: number;
}
export interface Mission {
  type: "kill" | "talk";
  monsters?: MonsterId[];
  npc?: string;
  need: number;
  progress: number;
  saga: number;
  number: number;
}

export function missionAt(run: Run): Mission {
  const s = run.sagaIndex;
  const m = run.missionIndex;
  if (m === TUNE.MISSIONS_PER_SAGA - 1) {
    return { type: "talk", npc: TALK_TARGETS[s % TALK_TARGETS.length], need: 1, progress: 0, saga: s + 1, number: m + 1 };
  }
  return {
    type: "kill",
    monsters: KILL_PAIRS[s % KILL_PAIRS.length],
    need: Math.min(TUNE.KILL_MAX, TUNE.KILL_BASE + s * TUNE.KILL_STEP),
    progress: run.count,
    saga: s + 1,
    number: m + 1,
  };
}

// ---------- Árvore Shuriken (shinobi-system.js) ----------
export interface TreeState {
  etapas: number;
  sagas: number;
  ranks: number;
  mastery: Record<Element, number>;
  fusions: string[];
  equipped: { ativa: string[]; passiva: string[] };
  spent: number;
}

export function newTree(elements: [Element, Element]): TreeState {
  const mastery: Record<Element, number> = { fogo: 0, agua: 0, vento: 0, terra: 0, raio: 0 };
  mastery[elements[0]] = 1;
  mastery[elements[1]] = 1;
  return { etapas: 0, sagas: 0, ranks: 0, mastery, fusions: [], equipped: { ativa: [], passiva: [] }, spent: 0 };
}
export const pointsTotal = (t: TreeState) => t.etapas + 2 * t.sagas + 2 * t.ranks;
export const pointsFree = (t: TreeState) => pointsTotal(t) - t.spent;
export const RESPEC_COST = 500;

// ---------- Progressão do personagem ----------
export const xpToNext = (level: number) => Math.round(40 + level * level * 2.5);
export const rankIndex = (r: Rank) => Math.max(0, RANKS.indexOf(r));
export const hpMaxFor = (level: number, rank: Rank) => 100 + level * 10 + rankIndex(rank) * 25;
export const chakraMaxFor = (level: number, rank: Rank) => 60 + level * 6 + rankIndex(rank) * 20;
export const atkFor = (level: number, rank: Rank) => 8 + level * 1.8 + rankIndex(rank) * 3;

// ---------- Itens ----------
export type Rarity = "comum" | "incomum" | "raro" | "epico" | "lendario";
export const RARITIES: Rarity[] = ["comum", "incomum", "raro", "epico", "lendario"];
export const RARITY_LABEL: Record<Rarity, string> = { comum: "Comum", incomum: "Incomum", raro: "Raro", epico: "Épico", lendario: "Lendário" };
export const RARITY_COLOR: Record<Rarity, string> = { comum: "#c9d1d9", incomum: "#6fdc7a", raro: "#5aa8ff", epico: "#c07aff", lendario: "#ffb02e" };
export const GROUP_LABEL: Record<string, string> = {
  consumivel: "Consumível",
  material: "Material",
  ferramenta: "Ferramenta ninja",
  arma: "Arma",
  armadura: "Armadura",
  acessorio: "Acessório",
  jutsu: "Pergaminho de jutsu",
  tesouro: "Tesouro",
};

export interface PoolItem {
  name: string;
  itemId: number;
  group: string;
  rarity: Rarity;
  etapaMin: number;
}
export interface InvStack {
  itemId: number;
  rarity: Rarity;
  count: number;
}
export interface DropFaixa {
  id: string;
  nome: string;
  etapaMin: number;
  etapaMax: number | null;
  grupos: string[];
}
export interface DropTable {
  rules: { itemChancePerEtapa: number; maxStack: number };
  rarityWeightsByFaixa: Record<string, Record<Rarity, number>>;
  rankBonus: { perRank: Partial<Record<Rarity, number>>; maxTotalBonus: number };
  faixas: DropFaixa[];
  pool: PoolItem[];
}

export const INV_SLOTS = 24;
export const SHOP_STOCK: { itemId: number; rarity: Rarity; price: number }[] = [
  { itemId: 2689, rarity: "comum", price: 30 }, // Onigiri
  { itemId: 10541, rarity: "comum", price: 60 }, // Poção de Vida Pequena
  { itemId: 10540, rarity: "comum", price: 60 }, // Poção de Chakra Pequena
];

const GROUP_BASE_PRICE: Record<string, number> = { consumivel: 24, material: 14, ferramenta: 26, arma: 130, armadura: 110, acessorio: 95, jutsu: 210, tesouro: 420 };
const RARITY_PRICE_MULT = [1, 2.2, 5, 12, 30];
export function itemBasePrice(group: string, rarity: Rarity): number {
  return Math.round((GROUP_BASE_PRICE[group] ?? 20) * RARITY_PRICE_MULT[RARITIES.indexOf(rarity)]);
}

export type EquipSlot = "arma" | "armadura" | "acessorio";
export const EQUIP_SLOTS: EquipSlot[] = ["arma", "armadura", "acessorio"];
export function equipBonus(slot: EquipSlot, rarity: Rarity): { atk: number; hp: number; chakra: number } {
  const p = 1 + RARITIES.indexOf(rarity);
  if (slot === "arma") return { atk: 3 * p, hp: 0, chakra: 0 };
  if (slot === "armadura") return { atk: 0, hp: 16 * p, chakra: 0 };
  return { atk: p, hp: 4 * p, chakra: 10 * p };
}

export function consumableEffect(name: string, rarity: Rarity): { hp: number; chakra: number } {
  const p = [1, 1.8, 3.2, 5.5, 9][RARITIES.indexOf(rarity)];
  const n = name.toLowerCase();
  if (n.includes("chakra")) return { hp: 0, chakra: Math.round(40 * p) };
  if (n.includes("elixir") || n.includes("major") || n.includes("kit")) return { hp: Math.round(60 * p), chakra: Math.round(25 * p) };
  if (n.includes("antidoto")) return { hp: Math.round(20 * p), chakra: 0 };
  return { hp: Math.round(55 * p), chakra: 0 };
}

export const TIME_SCALE = 36; // 1 segundo real = 36 s de jogo (dia completo em 40 min); vide renderer
