import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";
import { DEFAULT_LOCALE, type Locale } from "./locales";

// Page content lives in content/<locale>/ as HTML fragments written by us
// (never user input); render-page.ts places them into the static HTML as-is.
// Any file missing from a translation falls back to the English original,
// so a half-finished translation never breaks the page.

const CONTENT_DIR = path.join(process.cwd(), "content");

async function readLocaleFile(locale: Locale, rel: string): Promise<{ text: string; fallback: boolean }> {
  try {
    return { text: await fs.readFile(path.join(CONTENT_DIR, locale, rel), "utf8"), fallback: false };
  } catch (err) {
    if (locale === DEFAULT_LOCALE) throw err;
    return { text: await fs.readFile(path.join(CONTENT_DIR, DEFAULT_LOCALE, rel), "utf8"), fallback: true };
  }
}

export type Section = { id: string; html: string; fallback: boolean };

export type PageContent = {
  chrome: string;
  dedication: string;
  sections: Section[];
  footer: string;
  treeJson: string;
};

export async function getPageContent(locale: Locale): Promise<PageContent> {
  "use cache";
  cacheLife("max");

  // The English section list is the source of truth for order and ids.
  const files = (await fs.readdir(path.join(CONTENT_DIR, DEFAULT_LOCALE, "sections")))
    .filter((f) => f.endsWith(".html"))
    .sort();

  const sections = await Promise.all(
    files.map(async (file) => {
      const { text, fallback } = await readLocaleFile(locale, `sections/${file}`);
      return { id: file.replace(/^\d+-/, "").replace(/\.html$/, ""), html: text, fallback };
    }),
  );

  const [chrome, dedication, footer, tree] = await Promise.all([
    readLocaleFile(locale, "chrome.html"),
    readLocaleFile(locale, "dedication.html"),
    readLocaleFile(locale, "footer.html"),
    readLocaleFile(locale, "tree.json"),
  ]);

  // Validate the JSON at build time, and make it safe to embed in a <script> tag.
  const treeJson = JSON.stringify(JSON.parse(tree.text)).replace(/</g, "\\u003c");

  return { chrome: chrome.text, dedication: dedication.text, sections, footer: footer.text, treeJson };
}

export type Ui = typeof import("../../content/en/ui.json");

export async function getUi(locale: Locale): Promise<Ui> {
  "use cache";
  cacheLife("max");
  const en = JSON.parse((await readLocaleFile(DEFAULT_LOCALE, "ui.json")).text) as Ui;
  if (locale === DEFAULT_LOCALE) return en;
  const { text, fallback } = await readLocaleFile(locale, "ui.json");
  if (fallback) return en;
  return deepMerge(en, JSON.parse(text)) as Ui;
}

// Missing keys in a translation fall back to English.
function deepMerge(base: unknown, over: unknown): unknown {
  if (typeof base !== "object" || base === null || typeof over !== "object" || over === null) {
    return over ?? base;
  }
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    out[k] = deepMerge((base as Record<string, unknown>)[k], v);
  }
  return out;
}
