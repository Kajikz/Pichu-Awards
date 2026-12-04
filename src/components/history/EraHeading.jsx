export default function EraHeading({ numeral, title, note }) {
  return (
    <div className="mb-5 flex items-end gap-4">
      <span className="font-display text-3xl leading-none text-[#E6C97E]/45">{numeral}</span>
      <div className="flex-1 border-b border-white/[0.07] pb-2">
        <h2 className="font-display text-xl leading-tight text-white sm:text-2xl">{title}</h2>
        {note && <p className="mt-1.5 text-[9px] uppercase tracking-[0.24em] text-white/25">{note}</p>}
      </div>
    </div>
  );
}