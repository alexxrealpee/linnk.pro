interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Isotipo oficial de Linnk.Pro: anillo circular geométrico sólido (proporción 1:2:1).
 */
export function BrandMark({ size = 22, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 1.5C6.20101 1.5 1.5 6.20101 1.5 12C1.5 17.799 6.20101 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM12 6.75C9.10051 6.75 6.75 9.10051 6.75 12C6.75 14.8995 9.10051 17.25 12 17.25C14.8995 17.25 17.25 14.8995 17.25 12C17.25 9.10051 14.8995 6.75 12 6.75Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  showIsotipo?: boolean;
}

export function BrandLogo({
  size = "md",
  inverted = false,
  showIsotipo = true,
}: BrandLogoProps) {
  const markSize = size === "sm" ? 19 : size === "lg" ? 26 : 22;
  const textSize =
    size === "sm" ? "text-[17px]" : size === "lg" ? "text-2xl" : "text-xl";
  const colorClass = inverted ? "text-white" : "text-zinc-950";

  return (
    <span
      className={`inline-flex items-center gap-2 font-bold tracking-tight select-none ${colorClass}`}
    >
      {showIsotipo && <BrandMark size={markSize} />}
      <span className={textSize}>Linnk.Pro</span>
    </span>
  );
}
