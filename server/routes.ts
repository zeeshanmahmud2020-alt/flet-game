import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

const DICT_URL = "https://raw.githubusercontent.com/MinhasKamal/BengaliDictionary/master/BengaliWordList_40.txt";

async function seedDatabase() {
  try {
    const isEmpty = await storage.isDictionaryEmpty();
    if (isEmpty) {
      console.log("Seeding dictionary...");
      const response = await fetch(DICT_URL);
      const text = await response.text();
      const words = text.split('\n')
        .map(w => w.trim())
        .filter(w => w.length > 0)
        // Normalize unicode if needed, though raw fetch usually handles utf-8
        .map(w => w.normalize('NFC'));
      
      await storage.seedDictionary(words);
      console.log(`Seeded ${words.length} words into dictionary.`);
    } else {
      console.log("Dictionary already seeded.");
    }
  } catch (error) {
    console.error("Error seeding dictionary:", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Start seeding in background
  seedDatabase();

  app.get(api.dictionary.check.path, async (req, res) => {
    const { word } = req.params;
    // Decode URI component because words are non-ASCII
    const decodedWord = decodeURIComponent(word).normalize('NFC');
    const valid = await storage.checkWord(decodedWord);
    res.json({ valid });
  });

  app.get(api.scores.list.path, async (req, res) => {
    const topScores = await storage.getTopScores();
    res.json(topScores);
  });

  app.post(api.scores.create.path, async (req, res) => {
    try {
      const input = api.scores.create.input.parse(req.body);
      const score = await storage.addScore(input.username, input.score);
      res.status(201).json(score);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  return httpServer;
}
