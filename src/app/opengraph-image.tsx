import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt =
  "Linnk.Pro — Tu tarjeta digital y biografía. Todos tus enlaces en un solo lugar.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          color: "#09090b",
          padding: "72px 80px",
          border: "16px solid #09090b",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <svg width="48" height="48" viewBox="0 0 24 24">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 1.5C6.20101 1.5 1.5 6.20101 1.5 12C1.5 17.799 6.20101 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM12 6.75C9.10051 6.75 6.75 9.10051 6.75 12C6.75 14.8995 9.10051 17.25 12 17.25C14.8995 17.25 17.25 14.8995 17.25 12C17.25 9.10051 14.8995 6.75 12 6.75Z"
              fill="#09090b"
            />
          </svg>
          <span
            style={{
              fontSize: "40px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
            }}
          >
            Linnk.Pro
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "68px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
            }}
          >
            Tu tarjeta digital y biografía. Todos tus enlaces en un solo lugar.
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#52525b",
              lineHeight: 1.4,
            }}
          >
            Crea tu enlace para Instagram, TikTok, WhatsApp y código QR en
            segundos.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #e4e4e7",
            paddingTop: "24px",
            fontSize: "24px",
            color: "#3f3f46",
            fontWeight: 600,
          }}
        >
          <span>linnk.pro/tu-nombre</span>
          <span
            style={{
              backgroundColor: "#09090b",
              color: "#ffffff",
              padding: "10px 24px",
              borderRadius: "999px",
              fontSize: "20px",
            }}
          >
            Tarjeta Digital Minimalista
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
