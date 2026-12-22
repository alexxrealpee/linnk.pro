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
        ? "h-10 w-10 rounded-xl"
        : "h-8 w-8 rounded-xl";

  const iconSize = size === "sm" ? 15 : size === "lg" ? 20 : 17;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight select-none">
      <span
        className={`${iconBox} inline-flex items-center justify-center bg-gradient-to-br from-violet-600 via-indigo-600 to-fuchsia-600 text-white shadow-sm`}
      >
        <Link2 size={iconSize} strokeWidth={2.5} />
      </span>
      <span
        className={`${textSize} ${
          inverted ? "text-white" : "text-slate-900"
        }`}
      >
        linnk<span className="text-violet-600">.pro</span>
      </span>
    </span>
  );
}
