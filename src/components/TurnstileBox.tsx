"use client";

import { useEffect, useRef } from "react";

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};

/** Cloudflare Turnstile widget. It adds a hidden `cf-turnstile-response` input
 *  inside the surrounding <form>; the server verifies it. When `resetKey` changes
 *  (any value, compared by identity) the widget re-renders: a token works once. */
export function TurnstileBox({ siteKey, action, lang = "auto", resetKey }: { siteKey: string; action: string; lang?: string; resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return;
    let id: string | null = null;
    let cancelled = false;
    const w = window as unknown as { turnstile?: TurnstileApi };
    const render = () => {
      if (cancelled || !box.current || !w.turnstile || id) return;
      id = w.turnstile.render(box.current, { sitekey: siteKey, action, language: lang, theme: "light", size: "flexible" });
    };
    if (w.turnstile) render();
    else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
      if (!s) {
        s = document.createElement("script");
        s.src = SRC;
        s.async = true;
        document.head.appendChild(s);
      }
      s.addEventListener("load", render);
    }
    return () => {
      cancelled = true;
      if (id && w.turnstile) w.turnstile.remove(id);
    };
  }, [siteKey, action, lang, resetKey]);
  return <div ref={box} className="captcha" />;
}
