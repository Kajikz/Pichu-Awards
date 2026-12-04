import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const pad = (n) => String(n).padStart(2, "0");

function breakdown(ms) {
  const total = Math.max(0, ms);
  return [
    { label: "Dias", value: pad(Math.floor(total / 86400000)) },
    { label: "Horas", value: pad(Math.floor((total / 3600000) % 24)) },
    { label: "Min", value: pad(Math.floor((total / 60000) % 60)) },
    { label: "Seg", value: pad(Math.floor((total / 1000) % 60)) },
  ];
}

export default function Countdown({ target, size = "lg", className }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    if (!target) return;
    const tick = () => setLeft(new Date(target).getTime() - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  const parts = left === null ? breakdown(0).map((p) => ({ ...p, value: "--" })) : breakdown(left);
  const big = size === "lg";

  return (
    <div className={cn("flex items-stretch gap-2 sm:gap-3", className)}>
      {parts.map((part) => (
        <div
          key={part.label}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-sm",
            big ? "min-w-[68px] px-3 py-3 sm:min-w-[92px] sm:px-4 sm:py-4" : "min-w-[52px] px-2 py-2",
          )}
        >
          <span
            className={cn(
              "font-display font-bold tabular-nums text-white",
              big ? "text-2xl sm:text-4xl" : "text-lg",
            )}
          >
            {part.value}
          </span>
          <span
            className={cn(
              "mt-1 uppercase tracking-[0.2em] text-white/45",
              big ? "text-[9px] sm:text-[10px]" : "text-[9px]",
            )}
          >
            {part.label}
          </span>
        </div>
      ))}
    </div>
  );
}