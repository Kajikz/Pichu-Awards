import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
};

function initials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export default function Avatar({ name, src, size = "md", className, title }) {
  return (
    <span
      title={title || name || "Participante"}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/[0.06] font-semibold text-white/80",
        SIZES[size],
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={name || "Participante"} fittingType="fill" className="absolute inset-0 h-full w-full" />
      ) : (
        initials(name)
      )}
    </span>
  );
}