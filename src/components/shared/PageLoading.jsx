import { Loader2 } from "lucide-react";

export default function PageLoading({ label = "Preparando o palco..." }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <Loader2 className="h-6 w-6 animate-spin text-[#E6C97E]" />
      <p className="text-[11px] uppercase tracking-[0.3em] text-white/40">{label}</p>
    </div>
  );
}