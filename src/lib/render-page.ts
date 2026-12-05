import "server-only";
import { cacheLife } from "next/cache";
import { LISTED_LOCALES, LOCALE_INFO, barLocales, localePath, type Locale } from "./locales";
import { getPageContent, getUi } from "./content";

// The family-history pages are plain static HTML: no React and no framework
// JavaScript, just the content, two stylesheets and one small script. That keeps
// them light for readers on mobile data in PNG, readable with scripts off, and
// lets them run under a strict Content-Security-Policy (no inline script).

export const SITE = "https://solien.me";

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function abs(path: string) {
  return `${SITE}${path === "/" ? "/" : path}`;
}

export function languageBarHtml(current: Locale, label: string, rest = "") {
  const items = barLocales(current).map((l) => {
    const info = LOCALE_INFO[l];
    const cur = l === current ? ' aria-current="page"' : "";
    return `<li><a href="${localePath(l, rest)}" hreflang="${info.htmlLang}" lang="${info.htmlLang}"${cur}>${escapeHtml(info.nativeName)}</a></li>`;
  }).join("");
  return `<nav class="lang-bar" aria-label="${escapeHtml(label)}"><span class="lang-bar-label">${escapeHtml(label)}</span><ul>${items}</ul></nav>`;
}

export async function renderHomePage(locale: Locale): Promise<string> {
  "use cache";
  cacheLife("max");

  const [content, ui] = await Promise.all([getPageContent(locale), getUi(locale)]);
  const info = LOCALE_INFO[locale];
  const contribute = localePath(locale, "/contribute");
  const fill = (html: string) => html.replaceAll("{{contribute}}", contribute);

  const sections = content.sections
    .map((s) => {
      const type = info.draft ? "translation" : "correction";
      const label = info.draft ? ui.suggest.wording : ui.contribute.types.correction;
      const link = `<p class="suggest-link"><a href="${contribute}?type=${type}&amp;section=${encodeURIComponent(s.id)}">${escapeHtml(label)}</a></p>`;
      const notice = s.fallback ? `<p class="untranslated-note">${escapeHtml(ui.language.notTranslatedYet)}</p>` : "";
      let html = fill(s.html);
      if (s.fallback) html = html.replace(/^<section /, '<section lang="en-AU" ');
      const at = html.lastIndexOf("</div>");
      return at === -1 ? html : html.slice(0, at) + notice + link + html.slice(at);
    })
    .join("\n\n");

  const draftBanner = info.draft
    ? `<aside class="draft-banner" role="note"><p>${escapeHtml(ui.language.draftBanner)} <a href="${contribute}?type=translation">${escapeHtml(ui.language.draftBannerLink)}</a></p></aside>`
    : "";

  const url = abs(localePath(locale));
  const alternates = [
    ...LISTED_LOCALES.map((l) => `<link rel="alternate" hreflang="${LOCALE_INFO[l].htmlLang}" href="${abs(localePath(l))}">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}/">`,
  ].join("\n");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: ui.meta.title,
    description: ui.meta.description,
    url,
    inLanguage: info.htmlLang,
    about: {
      "@type": "Person",
      name: "James Peter Subtino Solien",
      alternateName: "Jimmy Malay",
      birthDate: "1853",
      deathDate: "1923-02-24",
    },
    author: { "@type": "Organization", name: "The Solien Family" },
  }).replace(/</g, "\\u003c");

  const t = (s: string) => escapeHtml(s);

  return `<!DOCTYPE html>
<html lang="${info.htmlLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${t(ui.meta.title)}</title>
<meta name="description" content="${t(ui.meta.description)}">
<meta name="author" content="The Solien Family">
${info.listed ? "" : `<meta name="robots" content="noindex">\n`}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="canonical" href="${url}">
${alternates}
<meta property="og:title" content="${t(ui.meta.ogTitle)}">
<meta property="og:description" content="${t(ui.meta.ogDescription)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${info.ogLocale}">
<meta property="og:image" content="${SITE}/jimmy-malay-portrait.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t(ui.meta.ogTitle)}">
<meta name="twitter:description" content="${t(ui.meta.ogDescription)}">
<meta name="twitter:image" content="${SITE}/jimmy-malay-portrait.jpg">
<link rel="preload" href="/fonts/f-0e24538e79.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/heritage.css">
<link rel="stylesheet" href="/css/additions.css">
<script type="application/ld+json">${jsonLd}</script>
<noscript><style>#loading{display:none}</style></noscript>
</head>
<body>
${languageBarHtml(locale, ui.language.label)}
${draftBanner}
${fill(content.chrome)}

<main id="main" class="container">

${content.dedication}

${sections}

</main>

${fill(content.footer)}

<script id="tree-data" type="application/json">${content.treeJson}</script>
<script src="/site.js" defer></script>
</body>
</html>
`;
}
