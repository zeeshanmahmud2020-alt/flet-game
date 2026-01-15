import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TileProps {
  char: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Tile({ char, onClick, disabled = false, size = "md", className }: TileProps) {
  const sizeClasses = {
    sm: "w-10 h-10 text-lg",
    md: "w-14 h-14 sm:w-16 sm:h-16 text-2xl sm:text-3xl",
    lg: "w-20 h-20 text-4xl",
  };

  return (
    <motion.button
      whileHover={!disabled ? { y: -2, scale: 1.05 } : {}}
      whileTap={!disabled ? { y: 2, scale: 0.95 } : {}}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex items-center justify-center font-bengali font-bold rounded-xl select-none transition-colors duration-200",
        "bg-gradient-to-br from-card to-card/50 border border-white/10",
        "shadow-lg shadow-black/20",
        !disabled && "hover:border-primary/50 hover:from-card hover:to-primary/10 cursor-pointer hover:shadow-primary/20",
        disabled && "opacity-50 cursor-not-allowed",
        sizeClasses[size],
        className
      )}
    >
      <span className={cn(
        "bg-clip-text text-transparent bg-gradient-to-br from-white to-white/70",
        !disabled && "group-hover:text-primary"
      )}>
        {char}
      </span>
      
      {/* Subtle shine effect */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
    </motion.button>
  );
}
