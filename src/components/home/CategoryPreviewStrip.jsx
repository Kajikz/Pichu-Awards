import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export default function CategoryPreviewStrip({ categories = [] }) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">categorias</p>
          <h2 className="mt-1 font-display text-lg font-bold uppercase tracking-wide text-white sm:text-xl">
            Em disputa
          </h2>
        </div>
        <Link
          to="/palpites"
          className="inline-flex min-h-[40px] items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45 hover:text-[#E6C97E]"
        >
          Ver todas <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            to="/palpites"
            className="group rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition hover:border-white/15 hover:bg-white/[0.04]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 line-clamp-2 text-sm font-medium leading-snug text-white/85 group-hover:text-white">
                {category.name}
              </p>
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C9A250]/80">
                {category.points} pts
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-white/35">{category.nomineeCount} indicados</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
