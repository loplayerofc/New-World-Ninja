"use client";
import type { Rank } from "@/lib/game/constants";
import type { SaveData } from "@/lib/game/engine";

export function ownerKey(): string {
  const k = "nto-owner-key";
  let v = typeof window !== "undefined" ? window.localStorage.getItem(k) : null;
  if (!v) {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    v = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(k, v);
  }
  return v;
}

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

export async function listCharacters(): Promise<CharSummary[]> {
  const res = await fetch(`/api/characters?owner=${ownerKey()}`, { cache: "no-store" });
  if (!res.ok) return [];
  const j = (await res.json()) as { characters: CharSummary[] };
  return j.characters;
}

export async function createCharacter(save: SaveData): Promise<string> {
  const res = await fetch("/api/characters", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ owner: ownerKey(), name: save.name, village: save.look.village, data: save }),
  });
  const j = (await res.json()) as { id?: string; error?: string };
  if (!res.ok || !j.id) throw new Error(j.error ?? "Falha ao criar o shinobi");
  return j.id;
}

export async function saveCharacter(id: string, save: SaveData, keepalive = false): Promise<boolean> {
  try {
    const res = await fetch(`/api/characters/${id}`, {
      method: "PUT",
      keepalive,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        owner: ownerKey(),
        rank: save.rank,
        level: save.level,
        etapas: save.tree.etapas,
        sagas: save.tree.sagas,
        kills: save.kills,
        data: save,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCharacter(id: string): Promise<void> {
  await fetch(`/api/characters/${id}?owner=${ownerKey()}`, { method: "DELETE" });
}

export async function loadRanking(): Promise<RankingRow[]> {
  const res = await fetch("/api/ranking", { cache: "no-store" });
  if (!res.ok) return [];
  const j = (await res.json()) as { ranking: RankingRow[] };
  return j.ranking;
}

export function fmtTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}
