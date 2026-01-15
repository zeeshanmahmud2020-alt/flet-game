import { useScores } from "@/hooks/use-game";
import { Trophy, Medal, User } from "lucide-react";
import { motion } from "framer-motion";

export function Leaderboard() {
  const { data: scores, isLoading } = useScores();

  // Sort scores descending
  const sortedScores = [...(scores || [])].sort((a, b) => b.score - a.score).slice(0, 10);

  return (
    <div className="bg-card/50 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-yellow-500" />
        <h2 className="text-xl font-bold text-white">Top Players</h2>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-white/5 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : sortedScores.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No scores yet. Be the first!
        </div>
      ) : (
        <div className="space-y-3">
          {sortedScores.map((entry, index) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-transparent hover:border-white/10"
            >
              <div className="flex items-center gap-4">
                <div className="w-8 flex justify-center font-bold text-muted-foreground">
                  {index === 0 && <Medal className="w-5 h-5 text-yellow-400" />}
                  {index === 1 && <Medal className="w-5 h-5 text-slate-400" />}
                  {index === 2 && <Medal className="w-5 h-5 text-amber-700" />}
                  {index > 2 && <span className="text-sm">#{index + 1}</span>}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm sm:text-base text-white">{entry.username}</span>
                </div>
              </div>
              <div className="font-mono font-bold text-primary">
                {entry.score.toLocaleString()}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
