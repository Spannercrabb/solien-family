import { LOCALE_INFO, barLocales, localePath, type Locale } from "@/lib/locales";

// Plain links (full page loads): the page's behaviour script runs once per load.
export function LanguageBar({ current, label, rest = "" }: { current: Locale; label: string; rest?: string }) {
  return (
    <nav className="lang-bar" aria-label={label}>
      <span className="lang-bar-label">{label}</span>
      <ul>
        {barLocales(current).map((l) => (
          <li key={l}>
            <a
              href={localePath(l, rest)}
              hrefLang={LOCALE_INFO[l].htmlLang}
              lang={LOCALE_INFO[l].htmlLang}
              aria-current={l === current ? "page" : undefined}
            >
              {LOCALE_INFO[l].nativeName}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DraftBanner({ text, linkText, href }: { text: string; linkText: string; href: string }) {
  return (
    <aside className="draft-banner" role="note">
      <p>
        {text} <a href={href}>{linkText}</a>
      </p>
    </aside>
  );
}
