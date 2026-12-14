import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Shinobis salvos. Não há contas: cada navegador guarda uma chave de dono (ownerKey)
// e só ela consegue listar, salvar e apagar os próprios personagens.
export const characters = pgTable("characters", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerKey: text("owner_key").notNull(),
  name: text("name").notNull(),
  village: text("village").notNull(),
  rank: text("rank").notNull().default("aluno"),
  level: integer("level").notNull().default(8),
  etapas: integer("etapas").notNull().default(0),
  sagas: integer("sagas").notNull().default(0),
  kills: integer("kills").notNull().default(0),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CharacterRow = typeof characters.$inferSelect;
