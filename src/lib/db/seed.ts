import { hashPassword } from "@/lib/auth";
import type { LinkRecord, UserRecord } from "@/types";

export interface SeedData {
  users: UserRecord[];
  links: LinkRecord[];
}

export function createSeedData(): SeedData {
  const now = new Date().toISOString();
  const demoUserId = "usr_demo_linnkpro";

  const demoUser: UserRecord = {
    id: demoUserId,
    email: "demo@linnk.pro",
    passwordHash: hashPassword("Demo1234!"),
    username: "demo",
    displayName: "Alex Rivera",
    bio: "Creador digital y diseñador de producto. Todos mis proyectos, redes y recursos en un solo enlace.",
    avatarUrl: "",
    avatarColor: "bg-zinc-950",
    backgroundImageUrl: "",
    qrImageUrl: "",
    customHtml: "",
    customHtmlPosition: "top",
    profileLayout: "minimal",
    themeId: "minimal",
    buttonStyle: "rounded",
    verified: true,
    socials: [
      { platform: "instagram", url: "https://instagram.com" },
      { platform: "twitter", url: "https://x.com" },
      { platform: "youtube", url: "https://youtube.com" },
      { platform: "github", url: "https://github.com" },
      { platform: "linkedin", url: "https://linkedin.com" },
    ],
    profileViews: 1284,
    createdAt: now,
    updatedAt: now,
  };

  const demoLinks: LinkRecord[] = [
    {
      id: "lnk_demo_1",
      userId: demoUserId,
      title: "Mi Portafolio & Proyectos",
      subtitle: "Diseño web, apps y casos de estudio 2026",
      url: "https://github.com/alexxrealpee/linnk.pro",
      icon: "🚀",
      featured: true,
      active: true,
      order: 0,
      clicks: 412,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "lnk_demo_2",
      userId: demoUserId,
      title: "Canal de YouTube",
      subtitle: "Tutoriales semanales sobre producto y código",
      url: "https://youtube.com",
      icon: "🎥",
      featured: false,
      active: true,
      order: 1,
      clicks: 289,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "lnk_demo_3",
      userId: demoUserId,
      title: "Newsletter Semanal Gratis",
      subtitle: "Ideas prácticas cada martes en tu correo",
      url: "https://substack.com",
      icon: "💌",
      featured: false,
      active: true,
      order: 2,
      clicks: 176,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "lnk_demo_4",
      userId: demoUserId,
      title: "Plantillas & Recursos",
      subtitle: "Descarga kits gratuitos para creadores",
      url: "https://figma.com",
      icon: "✨",
      featured: false,
      active: true,
      order: 3,
      clicks: 134,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "lnk_demo_5",
      userId: demoUserId,
      title: "Agenda una asesoría 1:1",
      subtitle: "Sesión de 30 min para impulsar tu marca",
      url: "https://cal.com",
      icon: "📅",
      featured: false,
      active: true,
      order: 4,
      clicks: 95,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { users: [demoUser], links: demoLinks };
}
