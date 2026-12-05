// Languages the site is published in. English is the source; the others are
// machine-drafted translations that family members can correct through the
// "suggest a better wording" links (see /contribute?type=translation).

export const LOCALES = ["en", "tpi", "ho", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

type LocaleInfo = {
  /** BCP 47 tag for <html lang> */
  htmlLang: string;
  /** og:locale */
  ogLocale: string;
  /** Name of the language, written in that language */
  nativeName: string;
  /** Machine translation not yet checked by a fluent speaker */
  draft: boolean;
  /** Shown in the language bar and hreflang tags. Unlisted pages still load by direct link but are noindex. */
  listed: boolean;
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  en: { htmlLang: "en-AU", ogLocale: "en_AU", nativeName: "English", draft: false, listed: true },
  tpi: { htmlLang: "tpi", ogLocale: "tpi_PG", nativeName: "Tok Pisin", draft: true, listed: true },
  ho: { htmlLang: "ho", ogLocale: "ho_PG", nativeName: "Hiri Motu", draft: true, listed: true },
  id: { htmlLang: "id", ogLocale: "id_ID", nativeName: "Bahasa Indonesia", draft: true, listed: false },
};

/** Languages offered in the language bar (hidden ones are left out). */
export const LISTED_LOCALES: readonly Locale[] = LOCALES.filter((l) => LOCALE_INFO[l].listed);

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Public URL path for a locale ("" for English, which lives at the root). */
export function localePath(locale: Locale, rest = ""): string {
  const base = locale === DEFAULT_LOCALE ? "" : `/${locale}`;
  const path = `${base}${rest}`;
  return path === "" ? "/" : path;
}
