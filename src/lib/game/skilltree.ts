import { ELEMENTS, ELEMENT_COLOR, ELEMENT_LABEL, STAGE_LABEL, type Element } from "./constants";

// ---------------------------------------------------------------------------------------------
// Árvore Shuriken (grafo de nós estilo "Path of Exile"). Os nós são desenhados como shurikens.
// Tudo é dado gerado de forma determinística: para expandir, basta acrescentar templates abaixo.
// Equilíbrio: nós pequenos dão ~1% (acumulam pouco), notáveis ~4–5% e pedras-chave dão um bônus
// grande COM desvantagem. Os totais passam por tetos (CAPS) para nada quebrar o jogo.
// ---------------------------------------------------------------------------------------------

export type StatKey =
  | "atkP" | "hpP" | "chakraP" | "critP" | "dodge" | "regenHp" | "regenCk" | "cdr" | "xpP" | "dropP"
  | "dr" | "potionP" | "healP" | "fusionP" | "fusionCost" | "djDur";
export type Mods = Partial<Record<StatKey, number>> & { el?: Partial<Record<Element, number>> };
export type NodeKind = "origin" | "mastery" | "small" | "notable" | "keystone" | "special";

export interface TreeNode {
  id: string;
  name: string;
  kind: NodeKind;
  x: number;
  y: number;
  cost: number;
  el?: Element;
  level?: number; // nível de maestria (nós "mastery")
  mods?: Mods;
  desc?: string;
  neighbors: string[];
}

export const STAT_LABEL: Record<StatKey, { label: string; unit?: "s" }> = {
  atkP: { label: "Ataque" },
  hpP: { label: "Vida máxima" },
  chakraP: { label: "Chakra máximo" },
  critP: { label: "Chance de crítico" },
  dodge: { label: "Esquiva" },
  regenHp: { label: "Regeneração de vida" },
  regenCk: { label: "Regeneração de chakra" },
  cdr: { label: "Redução de recarga" },
  xpP: { label: "XP ganho" },
  dropP: { label: "Chance de loot" },
  dr: { label: "Redução de dano recebido" },
  potionP: { label: "Eficácia de poções" },
  healP: { label: "Potência de cura" },
  fusionP: { label: "Dano de fusões" },
  fusionCost: { label: "Custo de chakra das fusões" },
  djDur: { label: "Duração do dojutsu", unit: "s" },
};

// tetos dos bônus vindos da árvore
export const CAPS: Partial<Record<StatKey, [number, number]>> = {
  critP: [-0.2, 0.3],
  dodge: [-0.1, 0.25],
  cdr: [-0.2, 0.3],
  dr: [-0.1, 0.3],
  fusionCost: [-0.3, 0.2],
  dropP: [-0.2, 0.4],
  xpP: [-0.2, 0.4],
  regenHp: [-0.5, 2],
  regenCk: [-0.5, 2],
  djDur: [0, 12],
};

export function describeMods(m: Mods): string[] {
  const out: string[] = [];
  for (const k of Object.keys(m) as StatKey[]) {
    if (k === ("el" as string)) continue;
    const v = m[k];
    if (v == null || v === 0) continue;
    const info = STAT_LABEL[k];
    const sign = v > 0 ? "+" : "";
    out.push(info.unit ? `${sign}${v} ${info.unit} · ${info.label}` : `${sign}${(v * 100).toFixed(Math.abs(v) < 0.1 && Math.abs(v * 1000) % 10 !== 0 ? 1 : 0).replace(".", ",")}% ${info.label}`);
  }
  if (m.el) for (const e of Object.keys(m.el) as Element[]) out.push(`${m.el[e]! > 0 ? "+" : ""}${Math.round(m.el[e]! * 100)}% dano de ${ELEMENT_LABEL[e]}`);
  return out;
}

export function aggregate(ids: Iterable<string>): Mods {
  const out: Mods = { el: {} };
  for (const id of ids) {
    const n = TREE.byId.get(id);
    if (!n?.mods) continue;
    for (const k of Object.keys(n.mods) as StatKey[]) {
      if (k === ("el" as string)) continue;
      out[k] = (out[k] ?? 0) + (n.mods[k] ?? 0);
    }
    if (n.mods.el) for (const e of Object.keys(n.mods.el) as Element[]) out.el![e] = (out.el![e] ?? 0) + n.mods.el[e]!;
  }
  for (const k of Object.keys(CAPS) as StatKey[]) {
    const c = CAPS[k]!;
    if (out[k] != null) out[k] = Math.max(c[0], Math.min(c[1], out[k]!));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
const STEP = 86;
const ROMAN = ["I", "II", "III", "IV"];
const LV_MULT = [1, 1.25, 1.5, 1.75];

const SMALL: Record<Element, [{ name: string; mods: Mods }, { name: string; mods: Mods }]> = {
  fogo: [{ name: "Brasa", mods: { atkP: 0.012 } }, { name: "Chama Viva", mods: { critP: 0.008 } }],
  agua: [{ name: "Maré", mods: { chakraP: 0.015 } }, { name: "Fluxo", mods: { regenCk: 0.04 } }],
  vento: [{ name: "Brisa", mods: { cdr: 0.008 } }, { name: "Folha ao Vento", mods: { dodge: 0.008 } }],
  terra: [{ name: "Rocha", mods: { hpP: 0.015 } }, { name: "Casca de Pedra", mods: { dr: 0.008 } }],
  raio: [{ name: "Faísca", mods: { critP: 0.008 } }, { name: "Descarga", mods: { atkP: 0.012 } }],
  yin: [{ name: "Sombra", mods: { dodge: 0.008 } }, { name: "Introspecção", mods: { xpP: 0.012 } }],
  yang: [{ name: "Vitalidade", mods: { regenHp: 0.05 } }, { name: "Luz Curativa", mods: { potionP: 0.03, healP: 0.03 } }],
};
const NOTABLE: Record<Element, { name: string; mods: Mods }> = {
  fogo: { name: "Vontade do Fogo", mods: { atkP: 0.04, el: { fogo: 0.08 } } },
  agua: { name: "Corrente Profunda", mods: { chakraP: 0.05, regenCk: 0.08, el: { agua: 0.08 } } },
  vento: { name: "Passo do Vendaval", mods: { cdr: 0.04, dodge: 0.02, el: { vento: 0.08 } } },
  terra: { name: "Pele de Rocha", mods: { hpP: 0.05, dr: 0.03, el: { terra: 0.08 } } },
  raio: { name: "Instinto do Trovão", mods: { critP: 0.03, atkP: 0.02, el: { raio: 0.08 } } },
  yin: { name: "Véu da Noite", mods: { dodge: 0.03, xpP: 0.03, el: { yin: 0.08 } } },
  yang: { name: "Luz Vital", mods: { regenHp: 0.1, potionP: 0.05, healP: 0.08, el: { yang: 0.08 } } },
};
const KEYSTONE: Record<Element, { name: string; mods: Mods; desc: string }> = {
  fogo: { name: "Chama Eterna", mods: { el: { fogo: 0.2 }, chakraP: -0.08 }, desc: "Fogo queima mais forte, mas o chakra rende menos." },
  agua: { name: "Oceano Interior", mods: { chakraP: 0.2, hpP: -0.06 }, desc: "Reservas de chakra imensas, corpo mais frágil." },
  vento: { name: "Tempestade Veloz", mods: { cdr: 0.1, atkP: -0.06 }, desc: "Habilidades recarregam muito mais rápido, golpes mais leves." },
  terra: { name: "Montanha Inabalável", mods: { hpP: 0.18, dr: 0.04, atkP: -0.06 }, desc: "Muito mais resistente, porém menos agressivo." },
  raio: { name: "Olho do Relâmpago", mods: { critP: 0.08, hpP: -0.1 }, desc: "Críticos frequentes, defesa reduzida." },
  yin: { name: "Dança das Sombras", mods: { dodge: 0.06, hpP: -0.06 }, desc: "Esquiva elevada, vida máxima menor." },
  yang: { name: "Vontade da Vida", mods: { regenHp: 0.5, potionP: 0.1, atkP: -0.06 }, desc: "Cura e poções muito mais fortes, ataque menor." },
};
const RING: [{ a: Mods; b: Mods }, { a: Mods; b: Mods }, { a: Mods; b: Mods }] = [
  { a: { atkP: 0.01 }, b: { hpP: 0.01 } },
  { a: { chakraP: 0.012 }, b: { critP: 0.006 } },
  { a: { regenCk: 0.03 }, b: { regenHp: 0.03 } },
];
const SPECIAL: { name: string; mods: Mods; desc: string }[] = [
  { name: "Maestria das Fusões", mods: { fusionP: 0.1 }, desc: "Fusões Kekkei Genkai e Tōta causam mais dano." },
  { name: "Economia de Chakra", mods: { fusionCost: -0.1 }, desc: "Fusões custam menos chakra." },
  { name: "Fôlego Shinobi", mods: { regenCk: 0.08 }, desc: "Recupera chakra um pouco mais rápido." },
  { name: "Olhar Aguçado", mods: { djDur: 3 }, desc: "Seu dojutsu/linhagem fica ativo por mais tempo." },
  { name: "Colecionador", mods: { dropP: 0.08 }, desc: "Mais chance de loot." },
  { name: "Equilíbrio Perfeito", mods: { atkP: 0.03, hpP: 0.03 }, desc: "Corpo e espírito em harmonia." },
  { name: "Instinto de Sobrevivência", mods: { regenHp: 0.1, dr: 0.03 }, desc: "Recupera-se melhor e sofre menos dano." },
];

export const NODE_COST: Record<NodeKind, number> = { origin: 0, mastery: 1, small: 1, notable: 2, keystone: 3, special: 2 };

function build() {
  const list: TreeNode[] = [];
  const byId = new Map<string, TreeNode>();
  const edges: [string, string][] = [];
  const add = (n: Omit<TreeNode, "neighbors" | "cost"> & { cost?: number }) => {
    const node: TreeNode = { ...n, cost: n.cost ?? NODE_COST[n.kind], neighbors: [] };
    list.push(node);
    byId.set(node.id, node);
    return node;
  };
  const link = (a: string, b: string) => {
    if (!byId.has(a) || !byId.has(b)) return;
    edges.push([a, b]);
    byId.get(a)!.neighbors.push(b);
    byId.get(b)!.neighbors.push(a);
  };
  const N = ELEMENTS.length;
  const dTheta = 360 / N;

  add({ id: "origin", name: "Origem", kind: "origin", x: 0, y: 0, desc: "O ponto de partida do seu caminho shinobi." });

  ELEMENTS.forEach((el, i) => {
    const th = ((-90 + i * dTheta) * Math.PI) / 180;
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    const px = -dy;
    const py = dx;
    for (let k = 1; k <= 4; k++) {
      const r = STEP * k;
      add({ id: `m:${el}:${k}`, name: `${ELEMENT_LABEL[el]} ${ROMAN[k - 1]}`, kind: "mastery", el, level: k, x: dx * r, y: dy * r, desc: `Eleva ${ELEMENT_LABEL[el]} para ${STAGE_LABEL[k]}: jutsu mais forte.` });
      link(k === 1 ? "origin" : `m:${el}:${k - 1}`, `m:${el}:${k}`);
      for (const [side, sgn] of [["a", -1], ["b", 1]] as const) {
        const tpl = SMALL[el][side === "a" ? 0 : 1];
        const mods: Mods = {};
        for (const key of Object.keys(tpl.mods) as StatKey[]) mods[key] = Math.round((tpl.mods[key] ?? 0) * LV_MULT[k - 1] * 10000) / 10000;
        add({ id: `s:${el}:${k}:${side}`, name: `${tpl.name} ${ROMAN[k - 1]}`, kind: "small", el, level: k, mods, x: dx * (r + 8) + px * 48 * sgn, y: dy * (r + 8) + py * 48 * sgn });
        link(`m:${el}:${k}`, `s:${el}:${k}:${side}`);
        if (k > 1) link(`s:${el}:${k - 1}:${side}`, `s:${el}:${k}:${side}`);
      }
    }
    const nt = NOTABLE[el];
    add({ id: `n:${el}`, name: nt.name, kind: "notable", el, mods: nt.mods, x: dx * STEP * 5, y: dy * STEP * 5 });
    link(`m:${el}:4`, `n:${el}`);
    link(`s:${el}:4:a`, `n:${el}`);
    link(`s:${el}:4:b`, `n:${el}`);
    const ks = KEYSTONE[el];
    add({ id: `k:${el}`, name: ks.name, kind: "keystone", el, mods: ks.mods, desc: ks.desc, x: dx * STEP * 6.15, y: dy * STEP * 6.15 });
    link(`n:${el}`, `k:${el}`);
  });

  // anéis entre ramos + nós especiais
  ELEMENTS.forEach((el, i) => {
    const el2 = ELEMENTS[(i + 1) % N];
    const t0 = -90 + i * dTheta;
    const tpl = RING[i % 3];
    const pos = (frac: number, rad: number) => {
      const a = ((t0 + dTheta * frac) * Math.PI) / 180;
      return { x: Math.cos(a) * rad, y: Math.sin(a) * rad };
    };
    const a = pos(0.36, STEP * 3 + 4);
    const b = pos(0.64, STEP * 3 + 4);
    add({ id: `r:${i}:a`, name: `Elo ${ELEMENT_LABEL[el]}–${ELEMENT_LABEL[el2]}`, kind: "small", mods: tpl.a, x: a.x, y: a.y });
    add({ id: `r:${i}:b`, name: `Elo ${ELEMENT_LABEL[el]}–${ELEMENT_LABEL[el2]}`, kind: "small", mods: tpl.b, x: b.x, y: b.y });
    link(`s:${el}:3:b`, `r:${i}:a`);
    link(`r:${i}:a`, `r:${i}:b`);
    link(`r:${i}:b`, `s:${el2}:3:a`);
    const sp = SPECIAL[i];
    const q = pos(0.5, STEP * 4.2);
    add({ id: `x:${i}`, name: sp.name, kind: "special", mods: sp.mods, desc: sp.desc, x: q.x, y: q.y });
    link(`r:${i}:a`, `x:${i}`);
    link(`r:${i}:b`, `x:${i}`);
  });

  // Spiral branches follow the broad blades, while IDs and prerequisites stay intact.
  for (const n of list) {
    const r=Math.hypot(n.x,n.y);
    if(!r)continue;
    const a=Math.atan2(n.y,n.x);
    const theta=a+0.42*(r/530);
    const radius= r <= 325 ? r : 325 + (r-325)/(530-325)*(bladeRadius(theta)-355);
    n.x=Math.cos(theta)*radius;
    n.y=Math.sin(theta)*radius;
  }
  // Keep neighboring node hit areas distinct even where the branches bend.
  const touch = (n: TreeNode) => n.kind === "origin" ? 25 : n.kind === "keystone" ? 27 : n.kind === "mastery" ? 22 : n.kind === "notable" ? 20 : n.kind === "special" ? 18 : 13;
  for (let pass = 0; pass < 75; pass++) {
    for (let i=0;i<list.length;i++) for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j],dx=b.x-a.x,dy=b.y-a.y;
      const d=Math.hypot(dx,dy)||0.01, gap=touch(a)+touch(b)+4;
      if(d>=gap)continue;
      const shift=(gap-d)*0.52, ux=dx/d, uy=dy/d;
      if(a.kind!=="origin"){a.x-=ux*shift;a.y-=uy*shift;}
      b.x+=ux*shift;b.y+=uy*shift;
    }
    for(const n of list){
      const r=Math.hypot(n.x,n.y), cap=bladeRadius(Math.atan2(n.y,n.x))-touch(n)-8;
      if(r>cap){n.x*=cap/r;n.y*=cap/r;}
    }
  }
  let maxR = 0;
  for (const n of list) maxR = Math.max(maxR, Math.hypot(n.x, n.y));
  return { list, byId, edges, maxR };
}

export function bladeRadius(a: number): number {
  const phase=((a+Math.PI/2)%(Math.PI/2)+Math.PI/2)%(Math.PI/2)/(Math.PI/2);
  const rise=phase<0.17 ? phase/0.17 : (1-phase)/0.83;
  return 440+255*Math.pow(rise,1.65);
}
export const SHURIKEN_PATH = Array.from({length:256},(_,i)=>{
  const a=-Math.PI/2+i*Math.PI*2/256;
  const r=bladeRadius(a);
  return `${i?"L":"M"}${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}`;
}).join(" ")+" Z";
export const TREE = build();

export function nodeColor(n: TreeNode): string {
  if (n.el) return ELEMENT_COLOR[n.el];
  if (n.kind === "special") return "#ffd23a";
  return "#c8d0e0";
}

// nós alocados de um save antigo (somente maestrias) → lista de ids
export function nodesFromMastery(mastery: Record<string, number>): string[] {
  const ids = ["origin"];
  for (const el of ELEMENTS) for (let k = 1; k <= (mastery[el] ?? 0); k++) ids.push(`m:${el}:${k}`);
  return ids;
}
