import { useEffect } from "react";
import confetti from "canvas-confetti";
import { Trophy, Crown } from "lucide-react";
import Avatar from "@/components/shared/Avatar";

export default function ChampionStage({ champion, celebrate = true }) {
  useEffect(() => {
    if (!celebrate || !champion) return;
    const end = Date.now() + 1600;
    const colors = ["#E6C97E", "#7928CA", "#00E5FF", "#FFFFFF"];
    let raf;
    const frame = () => {
      confetti({ particleCount: 4, spread: 75, origin: { y: 0.25 }, colors, scalar: 0.9 });
      if (Date.now() < end) raf = requestAnimationFrame(frame);
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, [celebrate, champion]);

  if (!champion) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#E6C97E]/35 bg-[#0B0C10] px-6 py-14 text-center">
      <div className="absolute inset-0 spotlight-gold" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6C97E] to-transparent" />
      <div className="relative">
        <p className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-[#E6C97E]">
          <Crown className="h-4 w-4" /> campeão do bolão
        </p>

        <div className="mt-6 flex justify-center">
          <div className="relative">
            <div className="absolute -inset-6 rounded-full spotlight-violet blur-xl" />
            <Avatar name={champion.name} src={champion.avatar_url} size="xl" className="relative ring-2 ring-[#E6C97E]/60" />
          </div>
        </div>

        <h2 className="mt-6 font-display text-[clamp(2rem,7vw,4.25rem)] font-bold uppercase leading-none tracking-tight text-white text-gold-glow">
          {champion.name}
        </h2>

        <div className="mt-5 flex items-center justify-center gap-2 font-display text-2xl font-bold text-[#E6C97E]">
          <Trophy className="h-6 w-6" />
          {champion.points} <span className="text-xs uppercase tracking-[0.2em] text-white/45">pontos</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs uppercase tracking-[0.16em] text-white/50">
          <span>
            <span className="text-[#10B981]">{champion.hits}</span> acertos
          </span>
          <span>
            <span className="text-[#EF4444]">{champion.misses}</span> erros
          </span>
          <span>{champion.accuracy}% de precisão</span>
          {champion.gotyHit && <span className="text-[#E6C97E]">acertou o GOTY</span>}
        </div>
      </div>
    </section>
  );
}