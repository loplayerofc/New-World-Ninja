import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { characters } from "@/db/schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.min(max, Math.max(min, n));
}

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const owner = new URL(req.url).searchParams.get("owner") ?? "";
  if (!UUID.test(id)) return Response.json({ error: "Não encontrado" }, { status: 404 });
  const rows = await db
    .select()
    .from(characters)
    .where(and(eq(characters.id, id), eq(characters.ownerKey, owner)))
    .limit(1);
  if (!rows[0]) return Response.json({ error: "Não encontrado" }, { status: 404 });
  return Response.json({ id: rows[0].id, name: rows[0].name, village: rows[0].village, data: rows[0].data });
}

// Salva o progresso (autosave).
export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return Response.json({ error: "Não encontrado" }, { status: 404 });
  let body: {
    owner?: string;
    rank?: string;
    level?: number;
    etapas?: number;
    sagas?: number;
    kills?: number;
    data?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const owner = String(body.owner ?? "");
  if (!body.data || typeof body.data !== "object") return Response.json({ error: "Dados ausentes" }, { status: 400 });
  const rank = ["aluno", "genin", "chunin", "jounin"].includes(String(body.rank)) ? String(body.rank) : "aluno";
  const res = await db
    .update(characters)
    .set({
      rank,
      level: int(body.level, 1, 999, 8),
      etapas: int(body.etapas, 0, 100000, 0),
      sagas: int(body.sagas, 0, 100000, 0),
      kills: int(body.kills, 0, 10000000, 0),
      data: body.data,
      updatedAt: new Date(),
    })
    .where(and(eq(characters.id, id), eq(characters.ownerKey, owner)))
    .returning({ id: characters.id });
  if (!res[0]) return Response.json({ error: "Não encontrado" }, { status: 404 });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const owner = new URL(req.url).searchParams.get("owner") ?? "";
  if (!UUID.test(id)) return Response.json({ error: "Não encontrado" }, { status: 404 });
  await db.delete(characters).where(and(eq(characters.id, id), eq(characters.ownerKey, owner)));
  return Response.json({ ok: true });
}
