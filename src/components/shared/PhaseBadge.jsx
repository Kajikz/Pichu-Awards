import { cn } from "@/lib/utils";
import { Radio, Lock, Trophy, Clock } from "lucide-react";

const PHASES = {
  voting: { label: "Votação aberta", icon: Clock, tone: "text-[#00E5FF] border-[#00E5FF]/40 bg-[#00E5FF]/10" },
  locked: { label: "Palpites encerrados", icon: Lock, tone: "text-[#F59E0B] border-[#F59E0B]/40 bg-[#F59E0B]/10" },
  live: { label: "Transmissão ao vivo", icon: Radio, tone: "text-[#10B981] border-[#10B981]/40 bg-[#10B981]/10" },
  finished: { label: "Encerrado", icon: Trophy, tone: "text-[#E6C97E] border-[#E6C97E]/40 bg-[#E6C97E]/10" },
};

export default function PhaseBadge({ phase = "voting", label, className }) {
  const config = PHASES[phase] || PHASES.voting;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]",
        config.tone,
        className,
      )}
    >
      <Icon className={cn("h-3.5 w-3.5", phase === "live" && "animate-pulse")} />
      {label || config.label}
    </span>
  );
}