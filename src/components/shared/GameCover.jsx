import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-[#2A1A4A] via-[#141019] to-[#0A0B0F]",
  "from-[#3B2A12] via-[#171310] to-[#0A0B0F]",
  "from-[#0E2C3A] via-[#101820] to-[#0A0B0F]",
  "from-[#331020] via-[#170F14] to-[#0A0B0F]",
  "from-[#1B2A3E] via-[#11161D] to-[#0A0B0F]",
  "from-[#2C1235] via-[#150F19] to-[#0A0B0F]",
];

function initials(name = "") {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export default function GameCover({ name = "", imageUrl, className, children, overlay = true }) {
  const idx = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % GRADIENTS.length;

  return (
    <div className={cn("relative overflow-hidden bg-[#0A0B0F]", className)}>
      {imageUrl ? (
        <Image src={imageUrl} alt={name} fittingType="fill" className="absolute inset-0 h-full w-full" />
      ) : (
        <>
          <div className={cn("absolute inset-0 bg-gradient-to-br", GRADIENTS[idx])} />
          <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-bold tracking-tight text-white/10">
            {initials(name)}
          </span>
        </>
      )}
      {overlay && (
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/40 to-transparent" />
      )}
      {children}
    </div>
  );
}