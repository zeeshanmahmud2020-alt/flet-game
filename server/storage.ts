import { db } from "./db";
import { dictionary, scores, type Score, type InsertScore } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  checkWord(word: string): Promise<boolean>;
  addScore(username: string, score: number): Promise<Score>;
  getTopScores(): Promise<Score[]>;
  seedDictionary(words: string[]): Promise<void>;
  isDictionaryEmpty(): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async checkWord(word: string): Promise<boolean> {
    const result = await db.select().from(dictionary).where(eq(dictionary.word, word)).limit(1);
    return result.length > 0;
  }

  async addScore(username: string, score: number): Promise<Score> {
    const [newScore] = await db.insert(scores).values({ username, score }).returning();
    return newScore;
  }

  async getTopScores(): Promise<Score[]> {
    return db.select().from(scores).orderBy(desc(scores.score)).limit(10);
  }

  async isDictionaryEmpty(): Promise<boolean> {
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(dictionary);
    return Number(count.count) === 0;
  }

  async seedDictionary(words: string[]): Promise<void> {
    // Insert in batches of 1000 to avoid query size limits
    const batchSize = 1000;
    for (let i = 0; i < words.length; i += batchSize) {
      const batch = words.slice(i, i + batchSize).map(w => ({ word: w }));
      await db.insert(dictionary).values(batch).onConflictDoNothing();
    }
  }
}

export const storage = new DatabaseStorage();
