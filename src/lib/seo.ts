import type { PublicProfile } from "@/types";

export const SITE_NAME = "Linnk.Pro";
export const DEFAULT_SITE_URL = "https://linnk.pro";

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return envUrl;
  }
  return DEFAULT_SITE_URL;
}

export const CORE_SEO_KEYWORDS = [
  "tarjeta digital",
  "tarjeta de presentación digital",
  "link en bio",
  "link in bio",
  "todos tus enlaces en un solo lugar",
  "página de enlaces",
  "enlace para biografía",
  "biografía de Instagram",
  "enlace para TikTok",
  "tarjeta digital con código QR",
  "árbol de enlaces",
  "página personal minimalista",
  "Linnk.Pro",
  "linnk.pro",
];

export const HOME_FAQS = [
  {
    question: "¿Cómo diseño mi tarjeta por chat con IA?",
    answer: "Añade tu foto, biografía y enlaces. En el panel abre Diseño por chat con IA y describe los colores y botones que quieres. La IA elige la combinación más cercana entre los estilos disponibles. Revisa la vista previa y guarda el resultado que prefieras.",
  },
  {
    question: "¿Cuánto cuesta rediseñar mi tarjeta?",
    answer: "Los dos primeros rediseños son gratis por cuenta. Cada propuesta generada cuenta como un uso, aunque la deshagas. Después puedes comprar dos más por $3.000 COP a través de Nequi. Sube el comprobante desde el panel para que podamos verificar el pago.",
  },
  {
    question: "¿Puedo seguir editando mi HTML?",
    answer: "Sí. En Diseño por chat con IA abre Opciones avanzadas para editar el HTML y CSS. La IA ajusta estilos sin reemplazar el contenido de tu tarjeta.",
  },
  {
    question: "¿Qué es Linnk.Pro y cómo funciona como tarjeta digital?",
    answer:
      "Linnk.Pro es una plataforma minimalista para crear tu tarjeta de presentación digital y página de biografía (link en bio). Reúne todos tus enlaces, redes sociales, WhatsApp, portafolio y código QR en una sola dirección personalizada como linnk.pro/tu-nombre.",
  },
  {
    question:
      "¿Cómo poner todos mis enlaces en un solo lugar para Instagram y TikTok?",
    answer:
      "Comparte tu Linnk.Pro en la biografía de Instagram o TikTok. Al crear tu página en Linnk.Pro desde el chat, obtienes una sola URL corta donde tus seguidores y clientes encuentran todos tus canales y botones de contacto.",
  },
  {
    question:
      "¿Puedo compartir mi Linnk.Pro como tarjeta de presentación con código QR?",
    answer:
      "Sí. Cada perfil en Linnk.Pro incluye automáticamente un código QR descargable en alta resolución (o puedes subir tu propio QR) para compartir tu tarjeta digital en reuniones, eventos, tarjetas impresas, menús o empaques.",
  },
  {
    question: "¿Cómo edito mis enlaces, foto de perfil o fondo después de publicar?",
    answer:
      "Inicia sesión con tu cuenta de Google o correo para entrar a tu Dashboard. Desde allí puedes agregar, ordenar u ocultar enlaces, cambiar tu foto de perfil o imagen de fondo y consultar las visitas y clics en tiempo real.",
  },
];

export function buildHomeJsonLd() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        alternateName: ["linnk.pro", "Linnk Pro"],
        description:
          "Crea tu tarjeta digital y página de biografía minimalista. Reúne todos tus enlaces, redes sociales, WhatsApp y código QR en un solo lugar.",
        inLanguage: "es",
      },
      {
        "@type": "WebApplication",
        "@id": `${siteUrl}/#app`,
        name: `${SITE_NAME} — Tarjeta Digital y Link en Bio`,
        url: siteUrl,
        applicationCategory: "BusinessApplication",
        operatingSystem: "All",
        inLanguage: "es",
        description:
          "Creador conversacional de tarjeta de presentación digital y link en bio para Instagram, TikTok, WhatsApp y negocios.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: [
          "Tarjeta de presentación digital personalizada",
          "Todos tus enlaces en una sola URL para biografía",
          "Diseño por chat con IA y dos rediseños gratis",
          "Código QR descargable e integrable",
          "Analíticas de visitas y clics en tiempo real",
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };
}

export function buildProfileJsonLd(profile: PublicProfile) {
  const siteUrl = getSiteUrl();
  const profileUrl = `${siteUrl}/${profile.username}`;

  // Recolectar enlaces externos verificables para Entity SEO (sameAs)
  const sameAsSet = new Set<string>();
  for (const s of profile.socials) {
    if (s.url.startsWith("http://") || s.url.startsWith("https://")) {
      sameAsSet.add(s.url);
    }
  }
  for (const l of profile.links) {
    if (l.url.startsWith("http://") || l.url.startsWith("https://")) {
      sameAsSet.add(l.url);
    }
  }

  const hasHttpAvatar =
    profile.avatarUrl.startsWith("http://") ||
    profile.avatarUrl.startsWith("https://");

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${profileUrl}#profilepage`,
    url: profileUrl,
    name: `${profile.displayName} (@${profile.username}) | ${SITE_NAME}`,
    description:
      profile.bio ||
      `Tarjeta digital y enlaces oficiales de ${profile.displayName} en ${SITE_NAME}.`,
    inLanguage: "es",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: SITE_NAME,
      url: siteUrl,
    },
    mainEntity: {
      "@type": "Person",
      "@id": `${profileUrl}#identity`,
      name: profile.displayName,
      alternateName: `@${profile.username}`,
      identifier: profile.username,
      description: profile.bio || undefined,
      url: profileUrl,
      image: hasHttpAvatar
        ? profile.avatarUrl
        : `${profileUrl}/opengraph-image`,
      sameAs: Array.from(sameAsSet).slice(0, 20),
    },
  };
}
