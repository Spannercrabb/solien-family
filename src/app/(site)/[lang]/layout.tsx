import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { LOCALES, LOCALE_INFO, isLocale, localePath } from "@/lib/locales";
import { getUi } from "@/lib/content";
import "../heritage.css";
import "../additions.css";

const SITE = "https://solien.me";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const ui = await getUi(lang);
  const url = `${SITE}${localePath(lang) === "/" ? "/" : localePath(lang)}`;
  return {
    metadataBase: new URL(SITE),
    title: ui.meta.title,
    description: ui.meta.description,
    authors: [{ name: "The Solien Family" }],
    icons: { icon: "/favicon.svg" },
    alternates: {
      canonical: url,
      languages: Object.fromEntries([
        ...LOCALES.map((l) => [LOCALE_INFO[l].htmlLang, `${SITE}${localePath(l)}`]),
        ["x-default", `${SITE}/`],
      ]),
    },
    openGraph: {
      title: ui.meta.ogTitle,
      description: ui.meta.ogDescription,
      type: "website",
      url,
      locale: LOCALE_INFO[lang].ogLocale,
      images: ["/jimmy-malay-portrait.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title: ui.meta.ogTitle,
      description: ui.meta.ogDescription,
      images: ["/jimmy-malay-portrait.jpg"],
    },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={LOCALE_INFO[lang].htmlLang}>
      <body>{children}</body>
    </html>
  );
}
