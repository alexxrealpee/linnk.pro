import { Link2 } from "lucide-react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}

export function BrandLogo({ size = "md", inverted = false }: BrandLogoProps) {
  const iconBox =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
        ? "h-9 w-9 rounded-xl"
        : "h-8 w-8 rounded-lg";

  const iconSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight select-none">
      <span
        className={`${iconBox} inline-flex items-center justify-center ${
          inverted
            ? "bg-white text-zinc-950"
            : "bg-zinc-950 text-white"
        }`}
      >
        <Link2 size={iconSize} strokeWidth={2.25} />
      </span>
      <span
        className={`${textSize} ${
          inverted ? "text-white" : "text-zinc-950"
        }`}
      >
        linnk<span className="text-zinc-400">.pro</span>
      </span>
    </span>
  );
}
