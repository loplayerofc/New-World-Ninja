import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { characters } from "@/db/schema";

export const dynamic = "force-dynamic";

const VILLAGES = ["konoha", "suna", "kiri", "kumo", "iwa"];

// Lista os personagens de um dono (sem o payload pesado do jogo).
export async function GET(req: Request) {
  const owner = new URL(req.url).searchParams.get("owner");
  if (!owner || owner.length < 8) return Response.json({ characters: [] });
  const rows = await db
    .select({
      id: characters.id,
      name: characters.name,
      village: characters.village,
      rank: characters.rank,
      level: characters.level,
      etapas: characters.etapas,
      sagas: characters.sagas,
      kills: characters.kills,
      data: characters.data,
      updatedAt: characters.updatedAt,
    })
    .from(characters)
    .where(eq(characters.ownerKey, owner))
    .orderBy(desc(characters.updatedAt))
    .limit(6);
  return Response.json({ characters: rows });
}

// Cria um shinobi novo.
export async function POST(req: Request) {
  let body: { owner?: string; name?: string; village?: string; data?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const owner = String(body.owner ?? "");
  const name = String(body.name ?? "").trim();
  const village = String(body.village ?? "");
  if (owner.length < 8) return Response.json({ error: "Dono inválido" }, { status: 400 });
  if (!/^[A-Za-zÀ-ÿ]+( [A-Za-zÀ-ÿ]+)*$/.test(name) || name.length < 3 || name.length > 20) {
    return Response.json({ error: "Nome deve ter de 3 a 20 letras" }, { status: 400 });
  }
  if (!VILLAGES.includes(village)) return Response.json({ error: "Vila inválida" }, { status: 400 });
  if (!body.data || typeof body.data !== "object") {
    return Response.json({ error: "Dados ausentes" }, { status: 400 });
  }

  const existing = await db.select({ id: characters.id }).from(characters).where(eq(characters.ownerKey, owner));
  if (existing.length >= 6) return Response.json({ error: "Limite de 6 shinobis por navegador" }, { status: 400 });

  const [row] = await db
    .insert(characters)
    .values({ ownerKey: owner, name, village, data: body.data })
    .returning({ id: characters.id });
  return Response.json({ id: row.id }, { status: 201 });
}
