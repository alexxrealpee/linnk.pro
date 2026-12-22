import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { FirebaseAnalyticsInit } from "@/components/FirebaseAnalyticsInit";
import { CORE_SEO_KEYWORDS, getSiteUrl, SITE_NAME } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default:
      "Linnk.Pro — Tarjeta Digital y Link en Bio | Todos tus enlaces en un solo lugar",
    template: "%s | Linnk.Pro",
  },
  description:
    "Crea tu tarjeta de presentación digital y página para tu biografía (link en bio). Reúne todos tus enlaces de Instagram, TikTok, WhatsApp, redes sociales y código QR en un solo lugar.",
  keywords: CORE_SEO_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_LA",
    url: siteUrl,
    siteName: SITE_NAME,
    title:
      "Linnk.Pro — Tu tarjeta digital y biografía. Todos tus enlaces en un solo lugar.",
    description:
      "Crea gratis tu tarjeta digital minimalista con código QR y reúne todos tus enlaces de Instagram, TikTok, WhatsApp y portafolio en una sola URL.",
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Linnk.Pro — Tarjeta Digital y Link en Bio | Todos tus enlaces en un solo lugar",
    description:
      "Reúne todos tus enlaces, redes sociales, WhatsApp y código QR en tu propia tarjeta digital minimalista.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-screen bg-white text-zinc-950 antialiased">
        <FirebaseAnalyticsInit />
        {children}
      </body>
    </html>
  );
}
