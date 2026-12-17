// Dados e regras do Narutibia (portados de shinobi-system.js / idle-engine.js / combat-core.js
// do repositório original, agora em TypeScript e com valores ajustados para jogo ativo).

export const RANKS = ["aluno", "genin", "chunin", "tokubetsu", "jounin", "kage"] as const;
export type Rank = (typeof RANKS)[number];
export const RANK_LABEL: Record<Rank, string> = { aluno: "Academia", genin: "Genin", chunin: "Chunin", tokubetsu: "Tokubetsu Jonin", jounin: "Jonin", kage: "Kage" };
export const RANK_COLOR: Record<Rank, string> = { aluno: "#c9d1d9", genin: "#ff994e", chunin: "#6fb7ff", tokubetsu: "#4bd4c7", jounin: "#ff6969", kage: "#ffcf59" };

export const ELEMENTS = ["fogo", "agua", "vento", "terra", "raio", "yin", "yang"] as const;
export type Element = (typeof ELEMENTS)[number];
export const ELEMENT_LABEL: Record<Element, string> = { fogo: "Fogo", agua: "Água", vento: "Vento", terra: "Terra", raio: "Raio", yin: "Yin", yang: "Yang" };
export const ELEMENT_COLOR: Record<Element, string> = {
  fogo: "#ff6a2b",
  agua: "#3aa0ff",
  vento: "#8de8c0",
  terra: "#c49556",
  raio: "#ffe14a",
  yin: "#a070ff",
  yang: "#ffe9a0",
};
export const ELEMENT_JUTSU: Record<Element, { name: string; desc: string }> = {
  fogo: { name: "Katon: Goukakyuu", desc: "Grande bola de fogo que queima o alvo e quem estiver colado nele." },
  agua: { name: "Suiton: Suiryuudan", desc: "Dragão de água em alta pressão. Dano alto, perfura o alvo." },
  vento: { name: "Fuuton: Daitoppa", desc: "Rajada cortante que atinge todos em uma linha curta." },
  terra: { name: "Doton: Doryuudan", desc: "Lanças de pedra brotam sob o alvo e ao redor dele." },
  raio: { name: "Raiton: Gian", desc: "Relâmpago instantâneo. Nunca erra e atravessa defesas." },
  yin: { name: "Inton: Yami no Kiri", desc: "Véu de sombras que atordoa o alvo e quem estiver colado nele." },
  yang: { name: "Yōton: Hikari no Inori", desc: "Raio de luz vital: fere o alvo e restaura a sua vida." },
};

export const STAGE_LABEL = ["Não aprendido", "Iniciante", "Intermediário", "Avançado", "Mestre"];
export const MASTERY_MAX = 4;

export interface Fusion {
  id: string;
  a: Element;
  b: Element;
  c?: Element; // 3º elemento: Kekkei Tōta (fusão tripla)
  tier: 2 | 3;
  name: string;
  jutsu: string;
  color: string;
  color2: string;
  lore: string;
}

// Kekkei Genkai (2 elementos): [kekkei, jutsu, cor1, cor2, descrição]
const FUSION_NAMES: Record<string, [string, string, string, string, string]> = {
  "fogo+agua": ["Futton", "Névoa Fervente", "#ffd0a0", "#ff7a3a", "Liberação Vapor: névoa escaldante que corrói tudo que toca."],
  "fogo+vento": ["Shakuton", "Sol Escaldante", "#ffb060", "#ff4a2a", "Liberação Escaldante: uma esfera de calor extremo que consome o alvo."],
  "fogo+terra": ["Yōton", "Rio de Lava", "#ff7a2a", "#7a2a10", "Liberação Lava: rocha derretida que escorre sobre os inimigos."],
  "fogo+raio": ["Raikaton", "Relâmpago Escarlate", "#fff2a0", "#ff5a2a", "Raio incandescente que explode em chamas ao tocar o chão."],
  "fogo+yin": ["Amaterasu", "Chamas Negras", "#ff6a4a", "#14040a", "Fogo negro nascido do olhar: não se apaga até consumir o alvo."],
  "fogo+yang": ["Hōsenka", "Fênix Solar", "#fff0a0", "#ff8a2a", "Aves de fogo vital que queimam os inimigos e voltam ao céu."],
  "agua+vento": ["Hyōton", "Espinhos de Gelo", "#d8f6ff", "#6ac0ff", "Liberação Gelo (Clã Yuki): espinhos congelantes brotam do chão."],
  "agua+terra": ["Mokuton", "Raízes Ancestrais", "#6ad07a", "#3a8040", "Liberação Madeira (Clã Senju): troncos vivos prendem e esmagam."],
  "agua+raio": ["Ranton", "Tempestade Rasgante", "#9ad0ff", "#fff29a", "Liberação Tempestade (Kumo): nuvem de chuva e relâmpagos."],
  "agua+yin": ["Kiri-In", "Névoa Espectral", "#a8c8ff", "#2a2a5a", "Névoa densa e gelada que esconde e confunde quem entra nela."],
  "agua+yang": ["Seisui", "Água Vital", "#d0fff0", "#3aa0ff", "Torrente luminosa, pura e cortante como a primeira chuva."],
  "vento+terra": ["Jiton", "Ciclone Magnético", "#c8c8d8", "#6a6a90", "Liberação Magnetismo: areia de ferro dançando num ciclone."],
  "vento+raio": ["Subaton", "Lâmina Relâmpago", "#b8ffe8", "#fff29a", "Lâmina de vento carregada de eletricidade, rápida como um raio."],
  "vento+yin": ["Kazeyami", "Lâmina Fantasma", "#c0b0ff", "#2a1a4a", "Lâminas de vento invisíveis que cortam antes de serem vistas."],
  "vento+yang": ["Kamikaze", "Vendaval Divino", "#f0fff8", "#ffe9a0", "O vento sagrado que varre tudo à frente do shinobi."],
  "terra+raio": ["Bakuton", "Nuvem Explosiva", "#e0b0ff", "#ffe14a", "Liberação Explosão: argila e raio que detonam em cadeia."],
  "terra+yin": ["Yomi Numa", "Pântano dos Mortos", "#8a6a9a", "#2a1a30", "O chão vira lodo escuro que engole inimigos."],
  "terra+yang": ["Sōzō", "Criação Rochosa", "#fff0c0", "#a07a40", "A terra ganha vida: pilares e golens brotam do chão."],
  "raio+yin": ["Kuroiton", "Raio Negro", "#d8b0ff", "#1a0a2a", "Um relâmpago escuro que ignora qualquer defesa."],
  "raio+yang": ["Raijin", "Deus do Trovão", "#fffff0", "#ffcf2a", "A fúria do trovão em forma de luz."],
  "yin+yang": ["Onmyōton", "Esfera Yin-Yang", "#f0f0ff", "#2a1a40", "Liberação Yin-Yang: equilíbrio entre criação e destruição."],
};

// Kekkei Tōta (3 elementos): exigem rank Chunin+, os 3 elementos em Mestre e 2 pontos
const TRIPLE_NAMES: Record<string, [string, string, string, string, string]> = {
  "fogo+vento+terra": ["Jinton", "Poeira Atômica", "#fff0d0", "#d8884a", "Liberação Poeira: um cubo de poeira que desintegra tudo ao seu redor."],
  "vento+terra+raio": ["Shōton", "Cristal Prismático", "#f0e0ff", "#a070ff", "Liberação Cristal: prismas que refratam raios em todas as direções."],
  "agua+vento+raio": ["Arashiton", "Tufão Ceifador", "#c8f0ff", "#4a7aff", "Tufão carregado de eletricidade que arrasta e retalha."],
  "fogo+terra+raio": ["Gōyōton", "Magma Trovejante", "#ffd080", "#e0301a", "Magma incandescente sobrecarregado de raios."],
  "agua+terra+raio": ["Kōton", "Armadura Celestial", "#e8f0ff", "#7a90c8", "Aço celestial: lâminas metálicas condutoras de trovão."],
  "terra+yin+yang": ["Chibaku Tensei", "Planeta Devastado", "#d0c0ff", "#3a2a5a", "Gravidade absoluta: a terra se ergue e esmaga o campo."],
  "vento+raio+yin": ["Kirin", "Dragão Celestial", "#e8e0ff", "#5a3aff", "Um dragão de trovão negro que desce das nuvens."],
  "fogo+yin+yang": ["Susanoo", "Guerreiro Espectral", "#ffd0a0", "#7a2ad8", "Um guerreiro de chakra, em chamas e sombras, luta ao seu lado."],
};

export const FUSIONS: Fusion[] = (() => {
  const out: Fusion[] = [];
  for (let i = 0; i < ELEMENTS.length; i++) {
    for (let j = i + 1; j < ELEMENTS.length; j++) {
      const id = `${ELEMENTS[i]}+${ELEMENTS[j]}`;
      const n = FUSION_NAMES[id];
      out.push({ id, a: ELEMENTS[i], b: ELEMENTS[j], tier: 2, name: n[0], jutsu: n[1], color: n[2], color2: n[3], lore: n[4] });
    }
  }
  for (const [id, n] of Object.entries(TRIPLE_NAMES)) {
    const [a, b, c] = id.split("+") as [Element, Element, Element];
    out.push({ id, a, b, c, tier: 3, name: n[0], jutsu: n[1], color: n[2], color2: n[3], lore: n[4] });
  }
  return out;
})();
export const fusionCost = (f: Fusion) => (f.tier === 3 ? 52 : 36);
export const fusionPoints = (f: Fusion) => (f.tier === 3 ? 2 : 1);
export const fusionElements = (f: Fusion): Element[] => (f.c ? [f.a, f.b, f.c] : [f.a, f.b]);

export function fusionById(id: string | undefined): Fusion | undefined {
  return FUSIONS.find((f) => f.id === id);
}

// ---------- Dojutsus (técnicas oculares) ----------
export type DojutsuId = "nenhum" | "sharingan" | "byakugan" | "rinnegan" | "tenseigan" | "jougan" | "mangekyou" | "ketsuryugan" | "senju" | "yuki" | "kaguya" | "uzumaki";
export type LineageKind = "comum" | "dojutsu" | "kekkei";
// Efeitos numéricos de cada linhagem (lidos pelo motor). "A" = só enquanto a habilidade está ativa, "R" = por rank.
export interface DojutsuFx {
  critP?: number; critPR?: number; critA?: number;
  dodgeA?: number; dodgeAR?: number;
  stunHit?: number;
  regenA?: number;
  night?: boolean; showHp?: boolean;
  genjutsu?: number; // segundos de paralisia (raio 6) ao ativar (+0,3 s por rank)
  blastR?: number; blastMult?: number; blastStun?: number; // explosão em área ao ativar
  lifesteal?: number; chakraDrain?: number; // enquanto ativo
  healA?: number; chakraBackA?: number; // cura / chakra ao ativar (fração do máximo)
  atkP?: number; hpP?: number; chakraP?: number; chakraPR?: number; xpP?: number; // passivas
}
export interface Dojutsu {
  id: DojutsuId;
  name: string;
  clan: string;
  tagline: string;
  kind?: LineageKind;
  innate?: string; // fusão inata (id) liberada e equipada desde o início
  color: string;
  color2: string;
  eye: string; // cor dos olhos do personagem
  lore: string;
  forced: Element[]; // elementos concedidos pela linhagem
  free: number; // elementos que o jogador ainda escolhe
  perks: string[];
  stages: string[]; // evolução por rank (Aluno → Jounin)
  active: { name: string; desc: string; cost: number; cd: number; dur: number };
  fx: DojutsuFx;
}
export const DOJUTSUS: Record<DojutsuId, Dojutsu> = {
  nenhum: {
    id: "nenhum", name: "Shinobi Comum", clan: "Sem linhagem", tagline: "Esforço vence talento. Escolha livre de elementos.",
    color: "#7ab0ff", color2: "#2a4a9a", eye: "",
    lore: "Sem olhos especiais, sem sobrenome famoso — só determinação.",
    forced: [], free: 2,
    perks: ["2 elementos à sua escolha", "+10% de XP em todos os abates", "Foco Shinobi: recupera chakra"],
    stages: ["Aluno", "Genin", "Chunin", "Jounin"],
    active: { name: "Foco Shinobi", desc: "Recupera 45% do chakra máximo.", cost: 0, cd: 50, dur: 0 },
    fx: { xpP: 0.1, chakraBackA: 0.45 },
  },
  sharingan: {
    id: "sharingan", name: "Sharingan", clan: "Clã Uchiha", tagline: "Lê golpes, esquiva e acerta críticos. Nasce com Fogo.",
    color: "#e0182a", color2: "#7a0612", eye: "#c4101e",
    lore: "O Sharingan desperta diante da dor e do treino: lê cada movimento, antecipa golpes e liga o sangue Uchiha ao fogo. Evolui de 1 a 3 tomoe e, como Jounin, ao Mangekyō.",
    forced: ["fogo"], free: 1,
    perks: ["Fogo garantido + 1 elemento", "+5% de crítico (+2% por rank)", "Genjutsu paralisa inimigos ao ativar"],
    stages: ["Sharingan · 1 tomoe", "Sharingan · 2 tomoes", "Sharingan · 3 tomoes", "Mangekyō Sharingan"],
    active: { name: "Sharingan", desc: "18 s (+3 s por rank): 35% de chance de esquivar golpes e +22% de crítico. O genjutsu inicial paralisa inimigos próximos.", cost: 24, cd: 45, dur: 18 },
    fx: { critP: 0.05, critPR: 0.02, critA: 0.22, dodgeA: 0.35, dodgeAR: 0.05, genjutsu: 1.5 },
  },
  byakugan: {
    id: "byakugan", name: "Byakugan", clan: "Clã Hyūga", tagline: "Visão 360°, vê no escuro e sela o chakra inimigo. Nasce com Vento.",
    color: "#cfcff8", color2: "#5a5aa0", eye: "#dcdcf2",
    lore: "O Byakugan enxerga o fluxo de chakra em 360° e através da escuridão. Aliado ao Juuken, sela os tenketsu inimigos. Afinidade natural com o Vento (Hakke Kuushou).",
    forced: ["vento"], free: 1,
    perks: ["Vento garantido + 1 elemento", "+10% de chakra máximo (+4% por rank)", "Visão noturna e vida dos inimigos à vista"],
    stages: ["Byakugan", "Byakugan Aprimorado", "Byakugan Dominado", "Byakugan Supremo"],
    active: { name: "Byakugan · Juuken", desc: "18 s (+3 s por rank): 30% de chance de selar o inimigo (atordoa), chakra regenera 3× e visão noturna. Ao ativar, Hakke Kuushou fere quem está perto.", cost: 22, cd: 45, dur: 18 },
    fx: { chakraP: 0.1, chakraPR: 0.04, stunHit: 0.3, regenA: 3, night: true, showHp: true, blastR: 3, blastMult: 2, blastStun: 0.6 },
  },
  rinnegan: {
    id: "rinnegan", name: "Rinnegan", clan: "Olhos do Samsara", tagline: "O olho dos deuses. Yin e Yang garantidos, onda de gravidade.",
    color: "#b890ff", color2: "#3a2a70", eye: "#a98bd8",
    lore: "O Rinnegan é lenda: dizem que vê a trama entre vida e morte. Seu chakra nasce dividido em Yin e Yang, e sua pressão gravitacional esmaga tudo ao redor.",
    forced: ["yin", "yang"], free: 0,
    perks: ["Yin + Yang garantidos (sem escolha livre)", "+6% de ataque", "Shinra Tensei: explosão gravitacional em área"],
    stages: ["Rinnegan", "Rinnegan Despertado", "Rinnegan Dominado", "Rinnegan Supremo"],
    active: { name: "Rinnegan · Shinra Tensei", desc: "15 s (+3 s por rank): cada golpe absorve chakra do alvo. Ao ativar, uma onda de gravidade fere e atordoa quem está a até 4 tiles.", cost: 40, cd: 60, dur: 15 },
    fx: { atkP: 0.06, blastR: 4, blastMult: 3.2, blastStun: 1.6, chakraDrain: 3 },
  },
  tenseigan: {
    id: "tenseigan", name: "Tenseigan", clan: "Hyūga Ancestral", tagline: "Luz lunar que cura e protege. Nasce com Yang.",
    color: "#9ad8ff", color2: "#2a5aa0", eye: "#bfe8ff",
    lore: "Um despertar antigo do sangue Hyūga: o Tenseigan irradia chakra lunar, cura as feridas de quem o porta e transforma o shinobi em um sol azul no campo de batalha.",
    forced: ["yang"], free: 1,
    perks: ["Yang garantido + 1 elemento", "+12% de vida máxima", "Modo Chakra: cura, roubo de vida e regeneração"],
    stages: ["Tenseigan Latente", "Tenseigan Desperto", "Tenseigan Pleno", "Tenseigan · Modo Chakra"],
    active: { name: "Tenseigan · Modo Chakra", desc: "18 s (+3 s por rank): cura 25% da vida ao ativar, devolve 6% do dano causado em vida, chakra regenera 2× e 15% de esquiva.", cost: 26, cd: 50, dur: 18 },
    fx: { hpP: 0.12, healA: 0.25, lifesteal: 0.06, regenA: 2, dodgeA: 0.15 },
  },
  jougan: {
    id: "jougan", name: "Jōgan", clan: "Olhos da Fronteira", tagline: "Enxerga fissuras e fraquezas. Nasce com Yin.",
    color: "#5ae0d0", color2: "#1a6a64", eye: "#8ad8d0",
    lore: "O Jōgan vê o que o olhar comum não alcança: fronteiras, fissuras no ar e o rastro invisível dos inimigos. É o olho dos que vieram de além do céu.",
    forced: ["yin"], free: 1,
    perks: ["Yin garantido + 1 elemento", "+3% de crítico (+1% por rank)", "Visão noturna e vida dos inimigos à vista"],
    stages: ["Jōgan", "Jōgan Aprimorado", "Jōgan Dominado", "Jōgan Supremo"],
    active: { name: "Jōgan · Visão da Fronteira", desc: "18 s (+3 s por rank): 25% de esquiva, +15% de crítico, visão noturna e vida dos inimigos. O primeiro olhar paralisa quem está perto.", cost: 22, cd: 45, dur: 18 },
    fx: { critP: 0.03, critPR: 0.01, critA: 0.15, dodgeA: 0.25, night: true, showHp: true, genjutsu: 1 },
  },
  mangekyou: {
    id: "mangekyou", name: "Mangekyō Sharingan", clan: "Uchiha — Eterno", tagline: "Poder extremo com um preço: menos vida. Fogo + Yin.",
    color: "#ff2a44", color2: "#4a0010", eye: "#e0182a", kind: "dojutsu",
    lore: "Despertado por uma perda profunda, o Mangekyō concede poder devastador — mas consome o corpo de quem o usa.",
    forced: ["fogo", "yin"], free: 0,
    perks: ["Fogo + Yin garantidos", "+6% de crítico (+2% por rank)", "Amaterasu: explosão em área e muita esquiva — mas -6% de vida máxima"],
    stages: ["Mangekyō", "Mangekyō Despertado", "Mangekyō Dominado", "Mangekyō Eterno"],
    active: { name: "Mangekyō · Amaterasu", desc: "14 s (+3 s por rank): 30% de esquiva e +28% de crítico. Ao ativar, chamas negras ferem e atordoam quem está a até 3 tiles.", cost: 36, cd: 70, dur: 14 },
    fx: { critP: 0.06, critPR: 0.02, critA: 0.28, dodgeA: 0.3, dodgeAR: 0.05, hpP: -0.06, blastR: 3, blastMult: 3.4, blastStun: 1.2 },
  },
  ketsuryugan: {
    id: "ketsuryugan", name: "Ketsuryūgan", clan: "Olhos do Dragão Sanguíneo", tagline: "Golpes rápidos que drenam vida e chakra. Nasce com Raio.",
    color: "#e0304a", color2: "#5a0a1a", eye: "#c01830", kind: "dojutsu",
    lore: "Um olho raro, de escamas rubras e pupila de dragão: quem o possui caça em silêncio e retira vigor de cada ferida que causa.",
    forced: ["raio"], free: 1,
    perks: ["Raio garantido + 1 elemento", "+4% de crítico", "Dragão Sanguíneo: roubo de vida e de chakra"],
    stages: ["Ketsuryūgan", "Ketsuryūgan Aprimorado", "Ketsuryūgan Dominado", "Ketsuryūgan Supremo"],
    active: { name: "Ketsuryūgan · Dragão Sanguíneo", desc: "16 s (+3 s por rank): +20% de crítico, devolve 5% do dano em vida, absorve chakra e 15% de chance de atordoar a cada golpe.", cost: 26, cd: 50, dur: 16 },
    fx: { critP: 0.04, critA: 0.2, lifesteal: 0.05, chakraDrain: 2, stunHit: 0.15 },
  },
  senju: {
    id: "senju", name: "Clã Senju", clan: "Mokuton", tagline: "Madeira viva: cura e prende. Água + Terra e a fusão Mokuton inata.",
    color: "#6ad07a", color2: "#2a6a3a", eye: "", kind: "kekkei", innate: "agua+terra",
    lore: "O sangue dos Senju faz a madeira brotar da palma da mão. Raízes prendem inimigos enquanto a energia vital cura o shinobi.",
    forced: ["agua", "terra"], free: 0,
    perks: ["Água + Terra garantidos", "Fusão Mokuton já liberada e equipada", "+8% de vida máxima"],
    stages: ["Mokuton Latente", "Mokuton Desperto", "Mokuton Dominado", "Mokuton Supremo"],
    active: { name: "Mokuton · Floresta Viva", desc: "15 s (+3 s por rank): regeneração acelerada e 4% de roubo de vida. Ao ativar, raízes prendem e ferem quem está a até 3 tiles e curam você.", cost: 28, cd: 55, dur: 15 },
    fx: { hpP: 0.08, healA: 0.15, lifesteal: 0.04, regenA: 1.5, blastR: 3, blastMult: 2.2, blastStun: 1.0 },
  },
  yuki: {
    id: "yuki", name: "Clã Yuki", clan: "Hyōton", tagline: "Gelo cortante e esquiva. Água + Vento e a fusão Hyōton inata.",
    color: "#bfeaff", color2: "#3a78b8", eye: "", kind: "kekkei", innate: "agua+vento",
    lore: "No Clã Yuki, água e vento se fundem em gelo. Espelhos cristalinos aprisionam o inimigo e o shinobi dança entre eles.",
    forced: ["agua", "vento"], free: 0,
    perks: ["Água + Vento garantidos", "Fusão Hyōton já liberada e equipada", "+3% de crítico"],
    stages: ["Hyōton Latente", "Hyōton Desperto", "Hyōton Dominado", "Hyōton Supremo"],
    active: { name: "Hyōton · Espelhos de Gelo", desc: "12 s (+3 s por rank): 10% de esquiva. Ao ativar, espelhos de gelo ferem e congelam (atordoam por 1,8 s) quem está a até 3 tiles.", cost: 26, cd: 50, dur: 12 },
    fx: { critP: 0.03, dodgeA: 0.1, blastR: 3, blastMult: 2.4, blastStun: 1.8 },
  },
  kaguya: {
    id: "kaguya", name: "Clã Kaguya", clan: "Shikotsumyaku", tagline: "Ossos como armas: ataque alto, vida menor. Terra + 1.",
    color: "#f0eadc", color2: "#8a7a5a", eye: "", kind: "kekkei",
    lore: "Os Kaguya controlam os próprios ossos, transformando-os em lanças e espadas. Poder bruto em troca de resistência.",
    forced: ["terra"], free: 1,
    perks: ["Terra garantido + 1 elemento", "+10% de ataque, -5% de vida máxima", "Floresta de Ossos: espinhos em área"],
    stages: ["Shikotsumyaku", "Shikotsumyaku Desperto", "Shikotsumyaku Dominado", "Shikotsumyaku Supremo"],
    active: { name: "Shikotsumyaku · Floresta de Ossos", desc: "14 s (+3 s por rank): +10% de crítico. Ao ativar, espinhos de osso ferem e atordoam quem está a até 2 tiles.", cost: 24, cd: 45, dur: 14 },
    fx: { atkP: 0.1, hpP: -0.05, critA: 0.1, blastR: 2, blastMult: 2.8, blastStun: 0.8 },
  },
  uzumaki: {
    id: "uzumaki", name: "Clã Uzumaki", clan: "Correntes de Chakra", tagline: "Vitalidade e chakra enormes. Yang + 1.",
    color: "#ff8a5a", color2: "#9a2a1a", eye: "", kind: "kekkei",
    lore: "Os Uzumaki têm vitalidade lendária. Suas correntes de chakra prendem inimigos e os drenam enquanto renovam o próprio fôlego.",
    forced: ["yang"], free: 1,
    perks: ["Yang garantido + 1 elemento", "+12% de chakra máximo (+3% por rank)", "Correntes de Chakra: atordoa e absorve chakra"],
    stages: ["Uzumaki", "Uzumaki Desperto", "Uzumaki Dominado", "Uzumaki Supremo"],
    active: { name: "Uzumaki · Correntes de Chakra", desc: "15 s (+3 s por rank): 15% de chance de prender (atordoa) a cada golpe, absorve chakra e regenera 1,8×. Ao ativar, cura 10% da vida.", cost: 20, cd: 50, dur: 15 },
    fx: { chakraP: 0.12, chakraPR: 0.03, stunHit: 0.15, chakraDrain: 2, regenA: 1.8, healA: 0.1 },
  },
};
export const DOJUTSU_LIST: Dojutsu[] = Object.values(DOJUTSUS);
export const lineageKind = (d: Dojutsu): LineageKind => d.kind ?? (d.id === "nenhum" ? "comum" : "dojutsu");
export function startElements(dj: DojutsuId, picks: Element[]): [Element, Element] {
  const d = DOJUTSUS[dj];
  const all: Element[] = [...d.forced];
  for (const p of picks) if (all.length < 2 && !all.includes(p)) all.push(p);
  for (const e of ELEMENTS) if (all.length < 2 && !all.includes(e)) all.push(e);
  return [all[0], all[1]];
}
// falas extras de NPCs conforme a linhagem do jogador
export const DOJUTSU_NPC_LINES: Partial<Record<DojutsuId, Record<string, string>>> = {
  sharingan: {
    kakashi: "Esse olhar vermelho... Sharingan. Já conheci muitos Uchiha. Lembre-se: poder sem controle consome quem o carrega.",
    hokage: "Um Uchiha em nossa vila? A Vontade do Fogo também arde nos seus olhos. Use-os para proteger.",
    iruka: "Seus olhos chamam atenção, mas olhos não vencem sozinhos. Treine o corpo também.",
  },
  byakugan: {
    hokage: "O Byakugan dos Hyūga é um dos maiores tesouros de Konoha. Proteja-o, e proteja-se.",
    tsunade: "Enxerga o chakra, é? Então sabe bem o que acontece quando alguém o desperdiça. Cuide-se.",
    kakashi: "Byakugan... você vê o que o Sharingan só copia. Nada escapa dessa visão.",
  },
  rinnegan: {
    hokage: "Rinnegan... Pensei que fosse apenas uma lenda dos sábios. Que a vila nunca precise temer esses olhos — e que você nunca se perca neles.",
    kakashi: "Esses anéis roxos... Já vi um shinobi com eles mudar o rumo de uma guerra. Escolha seu caminho com cuidado.",
    tsunade: "Yin e Yang no mesmo corpo. Cura e destruição. Eu poderia estudar isso por anos, garoto.",
  },
  tenseigan: {
    tsunade: "Esse brilho azulado cura sem um único jutsu médico... Interessante. Muito interessante.",
    hokage: "O Tenseigan! Os Hyūga falavam dele como mito. Que a luz que você carrega sirva à vila.",
    iruka: "Seus olhos brilham como a lua! Só não esqueça: luz sem prudência também cega.",
  },
  jougan: {
    hokage: "Jōgan... os olhos de além do céu. Fique perto de Konoha. Há quem os procure.",
    kakashi: "Você vê coisas que eu nem imagino, não é? Fique de olho — e deixe-me de olho em você.",
    anko: "Olhos estranhos, hein? Tem algo a mais nesse seu olhar... Gosto disso!",
  },
  mangekyou: {
    kakashi: "Esse Mangekyō cobra um preço alto... Já vi o que ele fez com quem o carregou. Não o use além do necessário.",
    hokage: "Os olhos dos Uchiha que sofreram... Cuide da sua visão, jovem. E da sua alma.",
  },
  ketsuryugan: {
    tsunade: "Olhos de dragão? Nunca vi nada igual... Se se ferir, me procure antes de ficar estranho.",
    anko: "Esses olhos me dão arrepios — e eu adoro isso!",
  },
  senju: {
    hokage: "O sangue de Hashirama... Que a madeira que brota das suas mãos proteja Konoha como protegeu no passado.",
    tsunade: "Mokuton... meu avô ficaria orgulhoso. Cuide dessa herança, garoto.",
  },
  yuki: {
    kakashi: "Gelo nascido de água e vento... Raros são os Yuki. Cuidado: o frio também cega.",
    iruka: "O Clã Yuki! Os livros falam pouco de vocês. Escreva a sua própria história.",
  },
  kaguya: {
    anko: "Ossos como armas? Hahaha, gosto do seu estilo! Só não quebre nada importante.",
    tsunade: "Shikotsumyaku... poderoso, mas o corpo é frágil. Tome cuidado com a sua saúde.",
  },
  uzumaki: {
    hokage: "Um Uzumaki! A vitalidade do seu clã é lendária. Konoha precisa de pessoas assim.",
    kakashi: "Uzumaki... a Vontade do Fogo corre forte em vocês. Cuide dos seus amigos.",
  },
  nenhum: {
    iruka: "Sem linhagem especial? Ótimo. Os maiores shinobis da história foram os que mais suaram.",
    anko: "Sem dojutsu, sem clã famoso... eu gosto de você. Vai suar bastante, hein!",
  },
};

// ---------- História ----------
export interface StoryChapter {
  title: string;
  speaker: string; // NPC que narra
  paragraphs: string[];
  tip: string;
}
export const STORY_PROLOGUE: string[] = [
  "Cinco anos depois da Quarta Guerra Shinobi, o mundo vive uma paz frágil. Konoha foi reconstruída pedra por pedra, mas sob a vila os antigos selos que prendiam o chakra da Árvore Divina estão se rompendo.",
  "Nas estradas, bandos de renegados e feras famintas cercam os vilarejos. Olhos lendários voltaram a despertar em jovens de todas as nações. Os mais velhos chamam esta era de Novo Mundo Ninja.",
];
export const STORY_PROLOGUE_DOJUTSU: Record<DojutsuId, string> = {
  mangekyou: "A dor da perda despertou em você algo que os Uchiha temem: o Mangekyō. Cada vez que o usa, o mundo parece mais nítido — e seu corpo, mais frágil.",
  ketsuryugan: "Seus olhos tornaram-se rubros, com pupilas de dragão. Quem os vê sente que está sendo caçado. O Ketsuryūgan não perdoa a presa.",
  senju: "Quando você tocou a árvore do jardim, ela brotou sob suas mãos. O sangue dos Senju corre em você: a madeira obedece à sua vontade.",
  yuki: "Numa manhã fria, a água do seu copo congelou em forma de flor. O Clã Yuki, do gelo e do vento, vive em seu sangue.",
  kaguya: "Seus ossos respondem ao seu desejo: lanças brotam do braço sem dor. O sangue dos Kaguya é violento — e você precisa aprender a dominá-lo.",
  uzumaki: "Você sempre teve fôlego de sobra e um chakra que parece não acabar. O sangue dos Uzumaki, dizem, não conhece cansaço.",
  nenhum: "Você não nasceu com olhos especiais nem com um sobrenome famoso. Só tem determinação — e dizem que isso já derrubou lendas.",
  sharingan: "Na noite passada seus olhos arderam em vermelho pela primeira vez. Os Uchiha chamam isso de despertar. Agora cada movimento parece lento diante de você.",
  byakugan: "Ao amanhecer, as veias em volta dos seus olhos se estufaram e o mundo ganhou camadas: você enxerga o chakra correndo em tudo. O Byakugan despertou.",
  rinnegan: "Em seus sonhos, um mar de anéis roxos. Ao acordar, ondulações cobriam seus olhos. Nem os mais velhos sabem dizer de onde vêm os Olhos do Samsara.",
  tenseigan: "O chakra do seu clã pulsa diferente: uma luz branco-azulada, antiga como a Lua, brilha dentro dos seus olhos. Só os Hyūga mais antigos falam do Tenseigan.",
  jougan: "Você enxerga o que ninguém vê: fronteiras, fissuras no ar, o rastro invisível dos inimigos. O Jōgan é o olho dos que vieram de além do céu.",
};
export const STORY_PROLOGUE_END =
  "Hoje o Hokage convocou os novos aprendizes na praça. Mostre seu valor: cada missão cumprida revela um pouco mais do que se esconde além dos muros.";

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    title: "Capítulo 1 — Os Ratos da Muralha",
    speaker: "Hokage",
    paragraphs: [
      "Ratos e lobos fugindo das florestas direto para a vila não é coincidência. Algo os expulsou de lá.",
      "Meus ANBU encontraram, perto do portão leste, um fragmento de selo rompido. Alguém está arrancando os selos antigos, um por um.",
      "Os bandidos da estrada carregam peças desses selos. Quero saber o porquê. Fale com Tsunade quando estiver pronto.",
    ],
    tip: "Dica: gaste seus pontos shuriken na Árvore (T). Dois elementos em Mestre liberam um Kekkei Genkai.",
  },
  {
    title: "Capítulo 2 — A Estrada dos Bandidos",
    speaker: "Tsunade",
    paragraphs: [
      "Os bandidos usavam os fragmentos como talismãs: o selo os deixava mais fortes e mais cruéis. O líder, Kurogane, foi um ANBU de Konoha — desapareceu durante a guerra.",
      "Ele serve a alguém: a Ordem do Eclipse, que quer reunir os fragmentos e reabrir o ciclo do Samsara. Se conseguirem, não restará selo de pé.",
      "Procure o próximo fragmento nas montanhas geladas. Leve poções — e descanse quando o corpo pedir.",
    ],
    tip: "Dica: inimigos Elite (★) soltam loot raro garantido. Equipe armas e armaduras na mochila (I).",
  },
  {
    title: "Capítulo 3 — O Silêncio do Gelo",
    speaker: "Iruka",
    paragraphs: [
      "No Templo Gelado repousa o segundo fragmento. Samurais renegados o guardam: gente treinada, sem medo, paga pela Ordem.",
      "Lembre do que ensino na Academia: força sem propósito vira crueldade. Quem protege não luta para vencer, e sim para voltar para casa.",
      "Quando terminar, procure o Kakashi. Ele tem informações sobre o verdadeiro líder da Ordem.",
    ],
    tip: "Dica: use a caça automática na região atual e ajuste suas skills para vencer os inimigos locais.",
  },
  {
    title: "Capítulo 4 — O Rosto do Eclipse",
    speaker: "Kakashi",
    paragraphs: [
      "Kurogane era só um peão. O verdadeiro líder usa uma máscara de um único olho e fala de um Tsukuyomi sobre o mundo inteiro: um sonho eterno, sem dor... e sem escolha.",
      "Já vi esse sonho antes. Foi a pior ideia que um shinobi já teve. Os fragmentos que você recuperou o impedem de chegar ao Samsara.",
      "Os olhos lendários não despertam por acaso: a Ordem os caça. Fique perto dos seus aliados e nunca baixe a guarda.",
    ],
    tip: "Dica: a cada 3 sagas você recebe uma promoção até Kage. Seu dojutsu evolui em Genin, Chunin e Jonin.",
  },
  {
    title: "Capítulo 5 — O Selo da Lua",
    speaker: "Anko",
    paragraphs: [
      "Você reuniu os fragmentos e Konoha respira aliviada. Mas o último selo, o Selo da Lua, ainda está lá fora, além dos mapas.",
      "A Ordem recuou, não desapareceu. Cada vila terá que escolher entre proteger o equilíbrio frágil ou deixar o Eclipse tomar o céu.",
      "Seu nome já é conhecido. Se quiser continuar, os pergaminhos de missão nunca acabam: o mundo ninja é grande.",
    ],
    tip: "Dica: explore as terras selvagens e o deserto. Elites e samurais dão as melhores recompensas.",
  },
];
export const STORY_INTERLUDES: StoryChapter[] = [
  { title: "Interlúdio — Rumores", speaker: "Hokage", paragraphs: ["Mensageiros de Suna e Kumo relatam o mesmo: homens de máscara negra rondam os antigos templos. A Ordem do Eclipse ainda caça seus fragmentos.", "Continue forte. Cada missão sua mantém Konoha de pé."], tip: "Dica: refaça a Árvore Shuriken (T) para experimentar novas fusões." },
  { title: "Interlúdio — O Vale Silencioso", speaker: "Tsunade", paragraphs: ["Pessoas desaparecem perto do Vale do Fim. Sinais de chakra estranho — como selos sendo arrancados à força.", "Não vá sozinho se não estiver preparado. Treine, evolua e volte inteiro."], tip: "Dica: Kekkei Tōta (3 elementos) exigem rank Chunin+ e são muito mais fortes." },
  { title: "Interlúdio — Olhos que Brilham", speaker: "Kakashi", paragraphs: ["Há cada vez mais jovens com dojutsus despertos. Isso não é natural, e a Ordem sabe disso.", "Você é um dos poucos que podem fazer a diferença. Seja gentil com quem precisa e firme com quem ameaça."], tip: "Dica: abra o Diário (J) para reler a história e rever o tutorial." },
];
export function chapterFor(saga: number): StoryChapter {
  return saga < STORY_CHAPTERS.length ? STORY_CHAPTERS[saga] : STORY_INTERLUDES[(saga - STORY_CHAPTERS.length) % STORY_INTERLUDES.length];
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
  sprite?: "classic";
  wardrobe?: import("./combo").Accessory[];
  accessory?: import("./combo").Accessory;
  village: VillageId;
  hair: HairStyle;
  hairColor: string;
  eyeColor: string;
  skin: string;
}

// ---------- Monstros ----------
export type MonsterId = "mouse" | "wolf" | "boxer" | "bandit" | "icewolf" | "samurai" | "bear" | "rogue" | "hyena" | "puppet" | "shadowwolf" | "cultist" | "golem";
export interface MonsterDef {
  id: MonsterId;
  name: string;
  plural: string;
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
  mouse: { id: "mouse", name: "Rato", plural: "Ratos", hp: 28, atk: 5, moveMs: 360, atkMs: 1700, sight: 5, xp: 14, ryo: [2, 5], kind: "mouse", color: "#9c8f7a" },
  wolf: { id: "wolf", name: "Lobo", plural: "Lobos", hp: 55, atk: 11, moveMs: 250, atkMs: 1500, sight: 8, xp: 30, ryo: [4, 9], kind: "wolf", color: "#7d8795" },
  boxer: { id: "boxer", name: "Boxeador", plural: "Boxeadores", hp: 95, atk: 18, moveMs: 400, atkMs: 1500, sight: 7, xp: 55, ryo: [8, 16], kind: "humanoid", color: "#b5651d" },
  bandit: { id: "bandit", name: "Bandido Espadachim", plural: "Bandidos", hp: 120, atk: 24, moveMs: 360, atkMs: 1400, sight: 8, xp: 75, ryo: [12, 24], kind: "humanoid", color: "#6b4f3a" },
  icewolf: { id: "icewolf", name: "Lobo de Gelo", plural: "Lobos de Gelo", hp: 105, atk: 22, moveMs: 230, atkMs: 1400, sight: 8, xp: 70, ryo: [10, 20], kind: "wolf", color: "#8fc1e3" },
  samurai: { id: "samurai", name: "Samurai Renegado", plural: "Samurais", hp: 210, atk: 34, moveMs: 380, atkMs: 1300, sight: 9, xp: 140, ryo: [25, 50], kind: "humanoid", color: "#a33b3b" },
  bear: { id: "bear", name: "Urso Selvagem", plural: "Ursos", hp: 170, atk: 28, moveMs: 330, atkMs: 1500, sight: 7, xp: 95, ryo: [14, 28], kind: "wolf", color: "#7a5230" },
  rogue: { id: "rogue", name: "Ninja Renegado", plural: "Ninjas Renegados", hp: 160, atk: 32, moveMs: 300, atkMs: 1300, sight: 9, xp: 110, ryo: [18, 34], kind: "humanoid", color: "#2a2a38" },
  hyena: { id: "hyena", name: "Hiena do Deserto", plural: "Hienas", hp: 140, atk: 30, moveMs: 230, atkMs: 1300, sight: 8, xp: 95, ryo: [14, 26], kind: "wolf", color: "#c4a46a" },
  puppet: { id: "puppet", name: "Marionete de Guerra", plural: "Marionetes", hp: 210, atk: 36, moveMs: 400, atkMs: 1400, sight: 8, xp: 135, ryo: [24, 44], kind: "humanoid", color: "#a8845a" },
  shadowwolf: { id: "shadowwolf", name: "Lobo Sombrio", plural: "Lobos Sombrios", hp: 240, atk: 44, moveMs: 220, atkMs: 1250, sight: 9, xp: 170, ryo: [30, 56], kind: "wolf", color: "#3a3050" },
  cultist: { id: "cultist", name: "Cultista do Eclipse", plural: "Cultistas", hp: 270, atk: 48, moveMs: 340, atkMs: 1250, sight: 9, xp: 200, ryo: [40, 72], kind: "humanoid", color: "#16161f" },
  golem: { id: "golem", name: "Golem de Pedra", plural: "Golems", hp: 460, atk: 54, moveMs: 520, atkMs: 1600, sight: 7, xp: 280, ryo: [50, 90], kind: "humanoid", color: "#7a7a86" },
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
export const SAGA_NAMES = ["Saga da Vila", "Saga da Floresta", "Saga do Vale", "Saga das Montanhas", "Saga do Templo", "Saga do Deserto", "Saga do Eclipse"];
export const KILL_PAIRS: MonsterId[][] = [["mouse", "wolf"], ["boxer", "bandit"], ["icewolf", "samurai"], ["bear", "hyena"], ["rogue", "puppet"], ["shadowwolf", "cultist"], ["golem", "samurai"]];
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
  nodes?: string[]; // nós alocados na árvore (ver skilltree.ts)
}

export function newTree(elements: [Element, Element]): TreeState {
  const mastery: Record<Element, number> = { fogo: 0, agua: 0, vento: 0, terra: 0, raio: 0, yin: 0, yang: 0 };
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
// Preserve the four lineage milestones independently of the six uniforms.
export const ocularStage = (rank: Rank) => rank === "tokubetsu" ? 2 : Math.min(3, rankIndex(rank));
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

// ---------- Bot (caça automática configurável) ----------
export interface BotConfig {
  potHp: number; // usa poção de vida abaixo de X% (0 = nunca)
  potCk: number; // usa poção de chakra abaixo de X% (0 = nunca)
  healHp: number; // usa jutsu de cura (Yang / dojutsu curativo) abaixo de X% (0 = nunca)
  kawarimiHp: number; // Kawarimi abaixo de X% com inimigo colado (0 = nunca)
  dojutsu: "off" | "elite" | "group" | "always";
  fusion: "off" | "group" | "always";
  order: string[]; // prioridade das skills de ataque: f1, f2, e1, e2
  range: number; // raio de busca de alvos (tiles)
  prefer: "nearest" | "mission" | "elite" | "weak";
  ignoreElite: boolean;
  reserveCk: number; // reserva de chakra (%) que ataques não podem usar
  returnLow: boolean; // volta à Praça se acabarem as poções e a vida estiver baixa
}
export const DEFAULT_BOT: BotConfig = {
  potHp: 35,
  potCk: 10,
  healHp: 50,
  kawarimiHp: 40,
  dojutsu: "group",
  fusion: "group",
  order: ["f1", "f2", "e1", "e2"],
  range: 18,
  prefer: "mission",
  ignoreElite: false,
  reserveCk: 10,
  returnLow: false,
};
