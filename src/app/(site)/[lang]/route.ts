import { LOCALES, isLocale } from "@/lib/locales";
import { renderHomePage } from "@/lib/render-page";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function GET(_req: Request, { params }: RouteContext<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  return new Response(await renderHomePage(lang), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
