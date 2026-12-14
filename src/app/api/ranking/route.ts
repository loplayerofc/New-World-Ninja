import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { characters } from "@/db/schema";

export const dynamic = "force-dynamic";

// Hall dos shinobis: ordenado por rank, nível, sagas e abates.
export async function GET() {
  const rankOrder = sql`case ${characters.rank} when 'jounin' then 3 when 'chunin' then 2 when 'genin' then 1 else 0 end`;
  const rows = await db
    .select({
      id: characters.id,
      name: characters.name,
      village: characters.village,
      rank: characters.rank,
      level: characters.level,
      sagas: characters.sagas,
      etapas: characters.etapas,
      kills: characters.kills,
    })
    .from(characters)
    .orderBy(desc(rankOrder), desc(characters.level), desc(characters.sagas), desc(characters.kills))
    .limit(20);
  return Response.json({ ranking: rows });
}
