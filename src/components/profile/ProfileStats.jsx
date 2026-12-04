const CELL = "rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-3 text-center";

export default function ProfileStats({ stats }) {
  if (!stats) return null;

  const items = [
    { label: "pontos totais", value: stats.totalPoints },
    { label: "acertos", value: stats.hits },
    { label: "precisão", value: `${stats.accuracy}%` },
    { label: "melhor posição", value: stats.bestPosition ? `${stats.bestPosition}º` : "—" },
    { label: "edições", value: stats.editionsPlayed },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className={CELL}>
          <p className="font-display text-xl font-bold tabular-nums text-white">{item.value}</p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.16em] text-white/35">{item.label}</p>
        </div>
      ))}
    </div>
  );
}