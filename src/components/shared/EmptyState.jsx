import { Link } from "@tanstack/react-router";

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionTo }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-16 text-center">
      {Icon && <Icon className="mb-4 h-8 w-8 text-[#E6C97E]/70" />}
      <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-white/45">{description}</p>}
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-[#E6C97E]/40 px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#E6C97E] hover:bg-[#E6C97E]/10"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}