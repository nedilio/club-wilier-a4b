import { ImageResponse } from "next/og";
import { A4B_ISO, A4B_LOGO } from "@/components/branding/brand-paths";

export const alt = "Club All4Bikers – Tu tarjeta de socio digital";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const LOGO_WIDTH = 920;

// Solo logotipo e isotipo: el título ya acompaña a la imagen al compartir, y
// ImageResponse no tiene Montserrat, la única tipografía que admite el manual.
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        background: "#90b083",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "100px",
      }}
    >
      <svg width="150" height="150" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="50" fill="#000" />
        <path d={A4B_ISO.shape} fill="#fff" />
        <path d={A4B_ISO.cutout} fill="#000" />
      </svg>
      <svg
        width={LOGO_WIDTH}
        height={(LOGO_WIDTH * A4B_LOGO.height) / A4B_LOGO.width}
        viewBox={`0 0 ${A4B_LOGO.width} ${A4B_LOGO.height}`}
      >
        <path d={A4B_LOGO.path} fill="#000" />
      </svg>
    </div>,
    size,
  );
}
