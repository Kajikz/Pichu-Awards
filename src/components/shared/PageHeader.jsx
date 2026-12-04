export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.34em] text-[#E6C97E]/80">{eyebrow}</p>
        )}
        <h1 className="font-display text-[clamp(1.7rem,4vw,2.75rem)] font-bold uppercase leading-tight tracking-tight text-white">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-white/50">{description}</p>}
      </div>
      {action}
    </div>
  );
}