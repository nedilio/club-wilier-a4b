import { cn } from "@/lib/utils";
import { A4B_ISO } from "./brand-paths";

interface A4bIsoLogoProps {
  alt?: string;
  className?: string;
}

/**
 * Isotipo blanco sobre un círculo del color del texto. El manual permite el
 * círculo en negro, verde, gris o arena.
 */
export function A4bIsoLogo({ alt = "All4Bikers", className }: A4bIsoLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      className={cn("size-12 shrink-0 text-black", className)}
    >
      <circle cx="50" cy="50" r="50" fill="currentColor" />
      <path d={A4B_ISO.shape} fill="#fff" />
      <path d={A4B_ISO.cutout} fill="currentColor" />
    </svg>
  );
}
