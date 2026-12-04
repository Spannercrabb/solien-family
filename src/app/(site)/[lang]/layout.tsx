import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { LOCALES, LOCALE_INFO, isLocale } from "@/lib/locales";
import { SITE } from "@/lib/render-page";

// Layout for the React pages under a language (the contribution form).
// The family-history page itself is the static route handler next to this file.

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  icons: { icon: "/favicon.svg" },
};

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={LOCALE_INFO[lang].htmlLang}>
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags -- same files the static pages use */}
        <link rel="stylesheet" href="/css/heritage.css" precedence="default" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- same files the static pages use */}
        <link rel="stylesheet" href="/css/additions.css" precedence="default" />
      </head>
      <body>{children}</body>
    </html>
  );
}
