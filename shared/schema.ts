import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const dictionary = pgTable("dictionary", {
  word: text("word").primaryKey(),
});

export const scores = pgTable("scores", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  score: integer("score").notNull(),
});

export const insertScoreSchema = createInsertSchema(scores).omit({ id: true });

export type DictionaryWord = typeof dictionary.$inferSelect;
export type Score = typeof scores.$inferSelect;
export type InsertScore = z.infer<typeof insertScoreSchema>;
