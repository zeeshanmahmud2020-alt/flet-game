import { z } from "zod";
import { insertScoreSchema, scores } from "./schema";

export const api = {
  dictionary: {
    check: {
      method: "GET" as const,
      path: "/api/dictionary/check/:word",
      responses: {
        200: z.object({ valid: z.boolean() }),
      },
    },
  },
  scores: {
    list: {
      method: "GET" as const,
      path: "/api/scores",
      responses: {
        200: z.array(z.custom<typeof scores.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/scores",
      input: insertScoreSchema,
      responses: {
        201: z.custom<typeof scores.$inferSelect>(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
