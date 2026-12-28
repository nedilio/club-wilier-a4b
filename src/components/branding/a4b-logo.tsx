import { cn } from "@/lib/utils";
import { A4B_LOGO } from "./brand-paths";

interface A4bLogoProps {
  alt?: string;
  className?: string;
}

/**
 * Logotipo en el color del texto que lo contiene (el manual solo permite
 * blanco o negro). El ancho se define con `className` y nunca baja de 107 px.
 *
 * Área de seguridad: dejar libre alrededor al menos el alto de la "A",
 * que equivale a un 11% del ancho.
 */
export function A4bLogo({ alt = "All4Bikers", className }: A4bLogoProps) {
  return (
    <svg
      viewBox={`0 0 ${A4B_LOGO.width} ${A4B_LOGO.height}`}
      role="img"
      aria-label={alt}
      fill="currentColor"
      className={cn("h-auto w-40 min-w-[107px] shrink-0", className)}
    >
      <path d={A4B_LOGO.path} />
    </svg>
  );
}
