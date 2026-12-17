import type { MonsterId, VillageId } from "./constants";

// ---------------------------------------------------------------------------------------------
// Locais do mundo. Tudo é dado: para expandir o mapa basta acrescentar linhas aqui.
//  - "vila": zona segura (sem monstros), ponto de viagem rápida e nome no mapa.
//  - "zona": área de caça com monstros temáticos, nível sugerido e ponto de viagem rápida.
// As coordenadas são do mapa local (801×801) e são "coladas" no chão andável mais próximo.
// ---------------------------------------------------------------------------------------------
export interface Location {
  id: string;
  name: string;
  kind: "vila" | "zona";
  x: number;
  y: number;
  r: number; // raio da área
  lv: [number, number]; // nível sugerido
  mobs: [MonsterId, number][]; // monstros e pesos
  hint: string;
  region: string; // agrupamento no painel de viagem
  crest?: VillageId; // brasão da vila
  major?: boolean; // vila das 5 nações
  density?: number; // multiplicador de acampamentos
}

export const LOCATIONS: Location[] = [
  // ---------------- vilas ----------------
  { id: "suna", name: "Sunagakure", kind: "vila", x: 60, y: 745, r: 24, lv: [20, 30], mobs: [], hint: "Vila da Areia · zona segura", region: "Vilas", crest: "suna", major: true },
  { id: "kiri", name: "Kirigakure", kind: "vila", x: 588, y: 166, r: 24, lv: [22, 30], mobs: [], hint: "Vila da Névoa · zona segura", region: "Vilas", crest: "kiri", major: true },
  { id: "kumo", name: "Kumogakure", kind: "vila", x: 618, y: 771, r: 26, lv: [28, 36], mobs: [], hint: "Vila da Nuvem · zona segura", region: "Vilas", crest: "kumo", major: true },
  { id: "iwa", name: "Iwagakure", kind: "vila", x: 571, y: 290, r: 26, lv: [26, 38], mobs: [], hint: "Vila da Pedra · zona segura", region: "Vilas", crest: "iwa", major: true },
  { id: "colheita", name: "Vila da Colheita", kind: "vila", x: 490, y: 572, r: 18, lv: [14, 22], mobs: [], hint: "Aldeia agrícola · zona segura", region: "Vilas" },
  { id: "porto", name: "Porto do Sul", kind: "vila", x: 440, y: 788, r: 18, lv: [14, 24], mobs: [], hint: "Porto pesqueiro · zona segura", region: "Vilas" },
  { id: "vale", name: "Aldeia do Vale", kind: "vila", x: 290, y: 632, r: 18, lv: [18, 30], mobs: [], hint: "Aldeia entre colinas · zona segura", region: "Vilas" },

  // ---------------- zonas de caça · continente de Konoha ----------------
  { id: "dojo", name: "Dojo Abandonado", kind: "zona", x: 274, y: 389, r: 34, lv: [6, 12], mobs: [["boxer", 6], ["bandit", 3]], hint: "Boxeadores e bandidos", region: "Continente de Konoha" },
  { id: "floresta_oeste", name: "Floresta do Oeste", kind: "zona", x: 148, y: 520, r: 70, lv: [8, 14], mobs: [["bear", 5], ["wolf", 3], ["boxer", 2]], hint: "Ursos e lobos", region: "Continente de Konoha" },
  { id: "estrada_sul", name: "Estrada do Sul", kind: "zona", x: 468, y: 532, r: 58, lv: [10, 16], mobs: [["bandit", 5], ["boxer", 3], ["bear", 2]], hint: "Bandidos e boxeadores", region: "Continente de Konoha" },
  { id: "campos_sul", name: "Campos do Sul", kind: "zona", x: 466, y: 612, r: 55, lv: [14, 20], mobs: [["rogue", 5], ["bandit", 3], ["bear", 2]], hint: "Ninjas renegados", region: "Continente de Konoha" },
  { id: "vale_sombrio", name: "Vale Sombrio", kind: "zona", x: 293, y: 690, r: 90, lv: [22, 30], mobs: [["shadowwolf", 5], ["cultist", 3], ["rogue", 2]], hint: "Lobos sombrios e cultistas", region: "Continente de Konoha" },
  { id: "planalto_leste", name: "Planalto do Leste", kind: "zona", x: 636, y: 462, r: 80, lv: [24, 32], mobs: [["golem", 4], ["samurai", 4], ["hyena", 2]], hint: "Golems e samurais", region: "Continente de Konoha" },
  { id: "trovao", name: "Montanhas do Trovão", kind: "zona", x: 694, y: 272, r: 80, lv: [28, 36], mobs: [["samurai", 4], ["golem", 4], ["cultist", 2]], hint: "Samurais e golems", region: "Continente de Konoha" },

  // ---------------- terras além-mar ----------------
  { id: "planicie_arida", name: "Planície Árida", kind: "zona", x: 206, y: 352, r: 42, lv: [16, 22], mobs: [["hyena", 6], ["bandit", 2], ["rogue", 2]], hint: "Hienas do deserto", region: "Terras Distantes" },
  { id: "eclipse", name: "Ruínas do Eclipse", kind: "zona", x: 164, y: 292, r: 80, lv: [26, 34], mobs: [["cultist", 5], ["shadowwolf", 3], ["golem", 2]], hint: "Cultistas da Ordem do Eclipse", region: "Terras Distantes" },
  { id: "cordilheira", name: "Cordilheira de Pedra", kind: "zona", x: 526, y: 319, r: 80, lv: [30, 38], mobs: [["golem", 5], ["samurai", 3], ["cultist", 2]], hint: "Golems de pedra", region: "Terras Distantes" },
  { id: "desfiladeiro", name: "Desfiladeiro de Iwa", kind: "zona", x: 548, y: 322, r: 40, lv: [26, 34], mobs: [["golem", 5], ["samurai", 3], ["rogue", 2]], hint: "Golems e samurais", region: "Terras Distantes" },
  { id: "deserto_suna", name: "Deserto de Suna", kind: "zona", x: 72, y: 690, r: 52, lv: [20, 30], mobs: [["hyena", 4], ["puppet", 4], ["rogue", 2]], hint: "Hienas e marionetes de guerra", region: "Terras Distantes" },
  { id: "nevoa", name: "Ilhas da Névoa", kind: "zona", x: 586, y: 160, r: 55, lv: [22, 30], mobs: [["shadowwolf", 4], ["rogue", 3], ["cultist", 3]], hint: "Sombras na névoa", region: "Terras Distantes" },
  { id: "penhascos", name: "Penhascos de Kumo", kind: "zona", x: 680, y: 748, r: 40, lv: [24, 32], mobs: [["samurai", 5], ["golem", 3], ["rogue", 2]], hint: "Samurais e golems", region: "Terras Distantes" },
  { id: "ventos", name: "Ilha dos Ventos", kind: "zona", x: 779, y: 664, r: 36, lv: [20, 28], mobs: [["rogue", 5], ["samurai", 3], ["hyena", 2]], hint: "Ninjas renegados", region: "Terras Distantes" },

  // ---------------- geleiras ----------------
  { id: "geleira_sul", name: "Geleira do Sul", kind: "zona", x: 576, y: 622, r: 48, lv: [14, 22], mobs: [["icewolf", 6], ["samurai", 3]], hint: "Lobos de gelo", region: "Geleiras" },
  { id: "pico_gelado", name: "Pico Gelado", kind: "zona", x: 640, y: 639, r: 40, lv: [18, 26], mobs: [["icewolf", 5], ["samurai", 5]], hint: "Lobos de gelo e samurais", region: "Geleiras" },
  { id: "ilha_branca", name: "Ilha Branca", kind: "zona", x: 518, y: 746, r: 46, lv: [18, 26], mobs: [["icewolf", 5], ["samurai", 3], ["shadowwolf", 2]], hint: "Lobos de gelo", region: "Geleiras" },
  { id: "geleira_leste", name: "Geleira do Leste", kind: "zona", x: 778, y: 444, r: 40, lv: [22, 30], mobs: [["icewolf", 6], ["samurai", 4]], hint: "Lobos de gelo e samurais", region: "Geleiras" },
];

export const LOCATION_REGIONS = ["Vilas", "Continente de Konoha", "Geleiras", "Terras Distantes"];

// zonas que contêm algum dos monstros pedidos (ordenadas por peso desses monstros)
export function zonesForMonsters(types: MonsterId[]): Location[] {
  const score = (l: Location) => l.mobs.reduce((a, [m, w]) => a + (types.includes(m) ? w : 0), 0);
  return LOCATIONS.filter((l) => l.kind === "zona" && score(l) > 0).sort((a, b) => score(b) - score(a) || a.lv[0] - b.lv[0]);
}
