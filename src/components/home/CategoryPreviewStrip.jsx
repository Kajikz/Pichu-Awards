import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export default function CategoryPreviewStrip({ categories = [] }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
          Principais categorias
        </h2>
        <Link
          to="/palpites"
          className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/55 hover:text-[#E6C97E]"
        >
          Ver todas <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
        {categories.map((category) => (
          <div
            key={category.id}
            className="min-w-[210px] snap-start rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-[#7928CA]/50 hover:bg-white/[0.06]"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7928CA] brightness-150">
              {category.points} {category.points === 1 ? "ponto" : "pontos"}
            </p>
            <p className="mt-1.5 line-clamp-2 font-heading text-sm font-semibold text-white">{category.name}</p>
            <p className="mt-1 text-[11px] text-white/40">{category.nomineeCount} indicados</p>
          </div>
        ))}
      </div>
    </section>
  );
}