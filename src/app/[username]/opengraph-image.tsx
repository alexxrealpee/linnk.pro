import { ImageResponse } from "next/og";
import { getPublicProfileByUsername } from "@/lib/profile";
import { normalizeUsername } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default async function ProfileOpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const clean = normalizeUsername(username);
  const profile = await getPublicProfileByUsername(clean);

  const displayName = profile?.displayName || clean || "Linnk.Pro";
  const handle = profile?.username || clean || "perfil";
  const bio =
    profile?.bio ||
    `Tarjeta digital oficial y todos los enlaces de ${displayName} en un solo lugar.`;
  const showAvatar =
    Boolean(profile?.avatarUrl) && (profile?.avatarUrl.length ?? 0) <= 180000;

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
          padding: "68px 80px",
          border: "16px solid #09090b",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <svg width="36" height="36" viewBox="0 0 24 24">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 1.5C6.20101 1.5 1.5 6.20101 1.5 12C1.5 17.799 6.20101 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM12 6.75C9.10051 6.75 6.75 9.10051 6.75 12C6.75 14.8995 9.10051 17.25 12 17.25C14.8995 17.25 17.25 14.8995 17.25 12C17.25 9.10051 14.8995 6.75 12 6.75Z"
                fill="#09090b"
              />
            </svg>
            <span style={{ fontSize: "30px", fontWeight: 800 }}>Linnk.Pro</span>
          </div>

          <span
            style={{
              backgroundColor: "#f4f4f5",
              border: "1px solid #e4e4e7",
              padding: "8px 20px",
              borderRadius: "999px",
              fontSize: "22px",
              fontWeight: 600,
              color: "#27272a",
            }}
          >
            linnk.pro/{handle}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "36px",
          }}
        >
          {showAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile!.avatarUrl}
              alt={displayName}
              width={148}
              height={148}
              style={{
                width: "148px",
                height: "148px",
                borderRadius: "999px",
                objectFit: "cover",
                border: "3px solid #09090b",
              }}
            />
          ) : (
            <div
              style={{
                width: "148px",
                height: "148px",
                borderRadius: "999px",
                backgroundColor: "#09090b",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "52px",
                fontWeight: 800,
              }}
            >
              {getInitials(displayName)}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              maxWidth: "820px",
            }}
          >
            <div
              style={{
                fontSize: "60px",
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
              }}
            >
              {displayName.slice(0, 42)}
            </div>
            <div
              style={{
                fontSize: "27px",
                color: "#52525b",
                lineHeight: 1.35,
              }}
            >
              {bio.slice(0, 145)}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #e4e4e7",
            paddingTop: "22px",
            fontSize: "22px",
            color: "#52525b",
          }}
        >
          <span>Tarjeta digital · Todos los enlaces oficiales</span>
          <span style={{ fontWeight: 700, color: "#09090b" }}>
            {profile ? `${profile.links.length} enlaces` : "Disponible"}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
