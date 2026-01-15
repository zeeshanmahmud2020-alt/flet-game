import { useState } from "react";
import { useSubmitScore } from "@/hooks/use-game";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Trophy } from "lucide-react";
import confetti from "canvas-confetti";

interface ScoreSubmissionProps {
  score: number;
  isOpen: boolean;
  onClose: () => void;
  onReset: () => void;
}

export function ScoreSubmission({ score, isOpen, onClose, onReset }: ScoreSubmissionProps) {
  const [username, setUsername] = useState("");
  const { mutate: submitScore, isPending } = useSubmitScore();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    submitScore(
      { username, score },
      {
        onSuccess: () => {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
          toast({
            title: "Score Submitted!",
            description: `You placed on the leaderboard with ${score} points!`,
          });
          onClose();
          onReset();
          setUsername("");
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Could not submit score. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-card border-white/10 text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Trophy className="text-yellow-500" />
            Game Over!
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            You scored <span className="text-primary font-bold text-lg">{score}</span> points. 
            Enter your name to save your score to the leaderboard.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Input
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-background/50 border-white/10 focus:border-primary/50"
              maxLength={15}
            />
          </div>
          
          <div className="flex justify-end gap-3">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => {
                onClose();
                onReset();
              }}
              className="hover:bg-white/5"
            >
              Skip
            </Button>
            <Button 
              type="submit" 
              disabled={isPending || !username.trim()}
              className="bg-primary hover:bg-primary/90 text-white"
            >
              {isPending ? "Submitting..." : "Submit Score"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
