import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertScore } from "@shared/routes";
import { z } from "zod";

// ============================================
// DICTIONARY HOOKS
// ============================================

export function useCheckWord(word: string) {
  return useQuery({
    queryKey: [api.dictionary.check.path, word],
    queryFn: async () => {
      if (!word) return { valid: false };
      const url = buildUrl(api.dictionary.check.path, { word });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to check word");
      return api.dictionary.check.responses[200].parse(await res.json());
    },
    enabled: false, // Only run manually
    retry: false,
  });
}

// ============================================
// SCORES HOOKS
// ============================================

export function useScores() {
  return useQuery({
    queryKey: [api.scores.list.path],
    queryFn: async () => {
      const res = await fetch(api.scores.list.path);
      if (!res.ok) throw new Error("Failed to fetch scores");
      return api.scores.list.responses[200].parse(await res.json());
    },
  });
}

export function useSubmitScore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertScore) => {
      const validated = api.scores.create.input.parse(data);
      const res = await fetch(api.scores.create.path, {
        method: api.scores.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });
      if (!res.ok) throw new Error("Failed to submit score");
      return api.scores.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.scores.list.path] });
    },
  });
}
