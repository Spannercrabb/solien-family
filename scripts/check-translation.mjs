#!/usr/bin/env node
// Check a translation against the English source.
//
//   node scripts/check-translation.mjs <locale>      e.g. tpi, ho, id
//
// HTML fragments must keep the same sequence of tags with the same structural
// attributes (ids, classes, hrefs, src, data-*, style, {{placeholders}}); only
// visible text and the human-readable attributes (alt, title, placeholder,
// aria-label) may change. JSON files must keep the same keys, and in tree.json
// the same ids, names and types. Exits 1 on any problem.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const locale = process.argv[2];
if (!locale) {
  console.error("usage: node scripts/check-translation.mjs <locale>");
  process.exit(2);
}
const root = join(import.meta.dirname, "..", "content");
const TEXT_ATTRS = new Set(["alt", "title", "placeholder", "aria-label"]);
const problems = [];
const missing = [];

function tags(html) {
  const out = [];
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>"'\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g;
  const attrRe = /([^\s=>"'\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
  let m;
  while ((m = re.exec(html))) {
    const closing = m[0].startsWith("</");
    const attrs = [];
    let a;
    attrRe.lastIndex = 0;
    while ((a = attrRe.exec(m[2] || ""))) {
      const name = a[1].toLowerCase();
      const value = (a[2] || "").replace(/^["']|["']$/g, "");
      attrs.push(TEXT_ATTRS.has(name) ? `${name}=<text>` : `${name}=${value}`);
    }
    out.push(`${closing ? "/" : ""}${m[1].toLowerCase()} ${attrs.sort().join(" ")}`.trim());
  }
  return out;
}

function compareHtml(rel) {
  const en = readFileSync(join(root, "en", rel), "utf8");
  const p = join(root, locale, rel);
  if (!existsSync(p)) return missing.push(rel);
  const tr = readFileSync(p, "utf8");
  const a = tags(en), b = tags(tr);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      problems.push(`${rel}: tag #${i + 1} differs\n    en:  <${a[i] ?? "(none)"}>\n    ${locale}: <${b[i] ?? "(none)"}>`);
      return;
    }
  }
  const ph = (s) => (s.match(/\{\{\w+\}\}/g) || []).sort().join(",");
  if (ph(en) !== ph(tr)) problems.push(`${rel}: {{placeholders}} differ`);
  if (tr.trim() === en.trim()) problems.push(`${rel}: identical to English (not translated?)`);
}

function keys(obj, prefix = "") {
  if (typeof obj !== "object" || obj === null) return [prefix];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => keys(v, `${prefix}[${i}]`));
  return Object.keys(obj).sort().flatMap((k) => keys(obj[k], prefix ? `${prefix}.${k}` : k));
}

function compareJson(rel, check) {
  const p = join(root, locale, rel);
  if (!existsSync(p)) return missing.push(rel);
  let en, tr;
  try {
    en = JSON.parse(readFileSync(join(root, "en", rel), "utf8"));
    tr = JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    return problems.push(`${rel}: invalid JSON (${e.message})`);
  }
  const ka = keys(en).join("\n"), kb = keys(tr).join("\n");
  if (ka !== kb) problems.push(`${rel}: keys differ from English`);
  check?.(en, tr);
}

for (const f of ["chrome.html", "dedication.html", "footer.html"]) compareHtml(f);
for (const f of readdirSync(join(root, "en", "sections")).filter((f) => f.endsWith(".html"))) compareHtml(`sections/${f}`);
compareJson("ui.json");
compareJson("tree.json", (en, tr) => {
  const walk = (a, b, path) => {
    if (!b) return problems.push(`tree.json: missing node at ${path}`);
    for (const k of ["id", "name", "type", "collapsed"]) {
      if (a[k] !== b[k]) problems.push(`tree.json: ${path}.${k} changed ("${a[k]}" → "${b[k]}"); names and ids must stay as in English`);
    }
    (a.children || []).forEach((c, i) => walk(c, (b.children || [])[i], `${path}.children[${i}]`));
  };
  walk(en.root, tr.root, "root");
  en.marriageLinks.forEach((l, i) => {
    const t = tr.marriageLinks[i] || {};
    if (l.from !== t.from || l.to !== t.to) problems.push(`tree.json: marriageLinks[${i}] from/to changed`);
  });
});

if (missing.length) console.log(`Not translated yet (English is shown instead):\n  ${missing.join("\n  ")}`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`${locale}: structure matches English${missing.length ? " for every translated file" : " in every file"}.`);
