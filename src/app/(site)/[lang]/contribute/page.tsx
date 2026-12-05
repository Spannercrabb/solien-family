import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LISTED_LOCALES, LOCALE_INFO, isLocale, localePath } from "@/lib/locales";
import { getPageContent, getUi } from "@/lib/content";
import { SITE } from "@/lib/render-page";
import { DraftBanner, LanguageBar } from "@/components/LanguageBar";
import { ContributeForm, type SectionOption } from "@/components/ContributeForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/contribute">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const ui = await getUi(lang);
  return {
    title: `${ui.contribute.pageTitle} · Solien Besena`,
    description: ui.contribute.intro,
    alternates: {
      canonical: `${SITE}${localePath(lang, "/contribute")}`,
      languages: Object.fromEntries(LISTED_LOCALES.map((l) => [LOCALE_INFO[l].htmlLang, `${SITE}${localePath(l, "/contribute")}`])),
    },
    ...(LOCALE_INFO[lang].listed ? {} : { robots: { index: false } }),
  };
}

function decode(s: string) {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&(mdash|ndash);/g, "–")
    .replace(/&(rsquo|lsquo|#39);/g, "’")
    .replace(/&(ldquo|rdquo|quot);/g, "\"")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function ContributePage({ params }: PageProps<"/[lang]/contribute">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [ui, content] = await Promise.all([getUi(lang), getPageContent(lang)]);

  const sections: SectionOption[] = content.sections.map((s) => {
    const h2 = s.html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    return { id: s.id, label: h2 ? decode(h2[1]).replace(/\s+–.*$/, "") : s.id };
  });

  return (
    <>
      <LanguageBar current={lang} label={ui.language.label} rest="/contribute" />
      {LOCALE_INFO[lang].draft && (
        <DraftBanner text={ui.language.draftBanner} linkText={ui.language.draftBannerLink} href={`${localePath(lang, "/contribute")}?type=translation`} />
      )}
      <header className="form-masthead">
        <a href={localePath(lang)} className="form-brand">Solien Besena</a>
        <a href={localePath(lang)} className="form-back">{ui.contribute.backToSite}</a>
      </header>
      <main id="main" className="container form-page">
        <h1>{ui.contribute.pageTitle}</h1>
        <p className="form-intro">{ui.contribute.intro}</p>
        <ContributeForm
          ui={ui.contribute}
          locale={lang}
          sections={sections}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""}
          turnstileLang={lang === "id" ? "id" : lang === "en" ? "en" : "auto"}
        />
      </main>
    </>
  );
}
