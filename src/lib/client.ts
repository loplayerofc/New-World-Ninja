import type { Rank } from "@/lib/game/constants";
import type { SaveData } from "@/lib/game/engine";

// Persistência 100% local (localStorage). Substitui a API Next.js + PostgreSQL do projeto original,
// então o jogo roda como página estática, sem servidor nem banco de dados.

const STORE_KEY = "nwn-shinobis-v2";

export interface CharSummary {
  id: string;
  name: string;
  village: string;
  rank: Rank;
  level: number;
  etapas: number;
  sagas: number;
  kills: number;
  data: SaveData;
  updatedAt: string;
}

export interface RankingRow {
  id: string;
  name: string;
  village: string;
  rank: Rank;
  level: number;
  sagas: number;
  etapas: number;
  kills: number;
}

function readAll(): CharSummary[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as CharSummary[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeAll(list: CharSummary[]): boolean {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function summarize(id: string, save: SaveData): CharSummary {
  return {
    id,
    name: save.name,
    village: save.look.village,
    rank: save.rank,
    level: save.level,
    etapas: save.tree.etapas,
    sagas: save.tree.sagas,
    kills: save.kills,
    data: save,
    updatedAt: new Date().toISOString(),
  };
}

function uid(): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function listCharacters(): Promise<CharSummary[]> {
  return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createCharacter(save: SaveData): Promise<string> {
  const list = readAll();
  if (list.length >= 12) throw new Error("Limite de 12 shinobis neste navegador. Apague um para criar outro.");
  const id = uid();
  list.push(summarize(id, save));
  if (!writeAll(list)) throw new Error("Não foi possível salvar (armazenamento do navegador cheio ou bloqueado).");
  return id;
}

export async function saveCharacter(id: string, save: SaveData, _keepalive = false): Promise<boolean> {
  void _keepalive;
  const list = readAll();
  const i = list.findIndex((c) => c.id === id);
  const row = summarize(id, save);
  if (i >= 0) list[i] = row;
  else list.push(row);
  return writeAll(list);
}

export async function deleteCharacter(id: string): Promise<void> {
  writeAll(readAll().filter((c) => c.id !== id));
}

const RANK_ORDER: Record<string, number> = { aluno: 0, genin: 1, chunin: 2, jounin: 3 };

// "Hall dos Shinobis" local: todos os shinobis deste navegador
export async function loadRanking(): Promise<RankingRow[]> {
  return readAll()
    .map((c) => ({ id: c.id, name: c.name, village: c.village, rank: c.rank, level: c.level, sagas: c.sagas, etapas: c.etapas, kills: c.kills }))
    .sort(
      (a, b) =>
        (RANK_ORDER[b.rank] ?? 0) - (RANK_ORDER[a.rank] ?? 0) || b.sagas - a.sagas || b.level - a.level || b.etapas - a.etapas || b.kills - a.kills,
    )
    .slice(0, 20);
}

// Exportar / importar backup (JSON)
export function exportCharacter(id: string): string | null {
  const c = readAll().find((x) => x.id === id);
  return c ? JSON.stringify({ nwn: 2, character: c.data }, null, 0) : null;
}

export async function importCharacter(json: string): Promise<string> {
  let parsed: { nwn?: number; character?: SaveData };
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Arquivo inválido (não é JSON).");
  }
  const s = parsed.character;
  if (!s || s.v !== 1 || !s.name || !s.look || !s.tree || !Array.isArray(s.inventory)) throw new Error("Este arquivo não é um shinobi válido.");
  return createCharacter(s);
}

export function fmtTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}
