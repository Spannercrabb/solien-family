"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Ui } from "@/lib/content";
import { EMAIL_RE, LIMITS, PHONE_RE, TYPES, type SubmissionType } from "@/lib/submission";

export type SectionOption = { id: string; label: string };
type Strings = Ui["contribute"];
type ErrorCode = keyof Strings["errors"];
type Photo = { blob: Blob; url: string; name: string };

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
}

const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Shrink a photo on the phone before it is sent: longest side 1600 px, JPEG.
 *  Re-encoding through a canvas also drops EXIF (GPS, camera details). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    for (const [side, quality] of [[LIMITS.photoMaxSide, 0.82], [1280, 0.75], [1024, 0.7]] as const) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const w = Math.round(bitmap.width * scale);
      const h = Math.round(bitmap.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.drawImage(bitmap, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size <= LIMITS.photoTarget) return blob;
    }
    throw new Error("tooBig");
  } finally {
    bitmap.close();
  }
}

export function ContributeForm({
  ui, locale, sections, turnstileSiteKey, turnstileLang,
}: {
  ui: Strings;
  locale: string;
  sections: SectionOption[];
  turnstileSiteKey: string;
  turnstileLang: string;
}) {
  const [type, setType] = useState<SubmissionType>("photo");
  const [section, setSection] = useState("");
  const [living, setLiving] = useState<"yes" | "no" | "unsure">("yes");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busyPhotos, setBusyPhotos] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<{ code: ErrorCode; field?: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const captchaRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const uid = useId();
  const f = (name: string) => `${uid}-${name}`;

  // Pre-select from the link the reader followed (?type=translation&section=origin).
  // The page is prerendered without the query string, so this runs once after
  // hydration; reading it during render would make server and client disagree.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the URL after hydration */
    const t = q.get("type");
    if (t && (TYPES as readonly string[]).includes(t)) setType(t as SubmissionType);
    const s = q.get("section");
    if (s && sections.some((x) => x.id === s)) setSection(s);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [sections]);

  // Turnstile: load once, render into our box (again only after "send another").
  const done = status === "sent";
  useEffect(() => {
    if (!turnstileSiteKey || done) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !captchaRef.current || !window.turnstile || widgetId.current) return;
      widgetId.current = window.turnstile.render(captchaRef.current, {
        sitekey: turnstileSiteKey,
        action: "contribute",
        language: turnstileLang,
        theme: "light",
        size: "flexible",
      });
    };
    if (window.turnstile) render();
    else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
      if (!s) {
        s = document.createElement("script");
        s.src = TURNSTILE_SRC;
        s.async = true;
        document.head.appendChild(s);
      }
      s.addEventListener("load", render);
    }
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [turnstileSiteKey, turnstileLang, done]);

  // Take the reader to the field that needs fixing (or to the message).
  useEffect(() => {
    if (!error) return;
    const el = error.field ? formRef.current?.querySelector<HTMLElement>(`[name="${error.field}"]`) : null;
    if (el && error.field !== "photos") {
      el.focus();
      el.scrollIntoView({ block: "center" });
    } else {
      errorRef.current?.focus();
    }
  }, [error]);

  const photosRef = useRef<Photo[]>([]);
  useEffect(() => { photosRef.current = photos; }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  async function addPhotos(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    const files = Array.from(list);
    if (photos.length + files.length > LIMITS.photos) {
      setError({ code: "tooManyPhotos", field: "photos" });
      return;
    }
    setBusyPhotos(true);
    const added: Photo[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
        setError({ code: "notImage", field: "photos" });
        continue;
      }
      try {
        const blob = await shrink(file);
        added.push({ blob, url: URL.createObjectURL(blob), name: file.name });
      } catch (e) {
        setError({ code: e instanceof Error && e.message === "tooBig" ? "tooBig" : "notImage", field: "photos" });
      }
    }
    setPhotos((p) => [...p, ...added]);
    setBusyPhotos(false);
  }

  function removePhoto(i: number) {
    setPhotos((p) => {
      URL.revokeObjectURL(p[i].url);
      return p.filter((_, n) => n !== i);
    });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);

    // Check everything here first, so nobody on paid data uploads photos only to be
    // told a field is missing. The server checks everything again.
    const v = (k: string) => String(data.get(k) || "").trim();
    const fail = (code: ErrorCode, field?: string) => { setError({ code, field }); return true; };
    const invalidNow =
      (type === "tree" && !v("p_fullName") && fail("required", "p_fullName")) ||
      (type === "tree" && living !== "no" && data.get("p_consent") !== "yes" && fail("consent", "p_consent")) ||
      (type === "tree" && !v("p_parents") && fail("required", "p_parents")) ||
      (type === "translation" && !v("suggested") && fail("required", "suggested")) ||
      ((type === "story" || type === "correction") && !v("body") && fail("required", "body")) ||
      (type === "photo" && photos.length === 0 && fail("required", "photos")) ||
      (!v("name") && fail("required", "name")) ||
      (!v("email") && !v("phone") && fail("contact", "email")) ||
      (!!v("email") && !EMAIL_RE.test(v("email")) && fail("required", "email")) ||
      (!!v("phone") && !PHONE_RE.test(v("phone")) && fail("required", "phone")) ||
      (data.get("rights") !== "yes" && fail("rights", "rights"));
    if (invalidNow) return;
    if (turnstileSiteKey && !String(data.get("cf-turnstile-response") || "")) {
      return setError({ code: "captcha" });
    }

    data.delete("photos");
    if (type !== "translation") photos.forEach((p, i) => data.append("photos", p.blob, `photo-${i + 1}.jpg`));
    data.set("type", type);
    data.set("locale", locale);

    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/contribute", { method: "POST", body: data });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: ErrorCode; field?: string };
      if (res.ok && body.ok) {
        setStatus("sent");
        photos.forEach((p) => URL.revokeObjectURL(p.url));
        setPhotos([]);
        window.scrollTo({ top: 0 });
        return;
      }
      setError({ code: body.error && body.error in ui.errors ? body.error : "generic", field: body.field });
    } catch {
      setError({ code: "generic" });
    }
    setStatus("idle");
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }

  if (status === "sent") {
    return (
      <div className="form-done" role="status">
        <p>{ui.thanks}</p>
        <p className="form-done-actions">
          <button type="button" className="btn-pill btn-ink" onClick={() => { setStatus("idle"); formRef.current?.reset(); }}>
            {ui.sendAnother}
          </button>
          <a className="btn-pill btn-quiet" href={locale === "en" ? "/" : `/${locale}`}>{ui.backToSite}</a>
        </p>
      </div>
    );
  }

  const invalid = (name: string) => (error?.field === name ? true : undefined);
  const errId = f("error");
  const describedBy = (name: string, hint?: boolean) =>
    [hint ? f(`${name}-hint`) : null, error?.field === name ? errId : null].filter(Boolean).join(" ") || undefined;
  const showBody = type !== "translation";
  const bodyRequired = type === "story" || type === "correction";

  return (
    <form ref={formRef} className="contribute-form" onSubmit={submit} noValidate>
      <fieldset className="type-picker">
        <legend>{ui.typeLegend}</legend>
        {TYPES.map((t) => (
          <label key={t} className={type === t ? "is-on" : undefined}>
            <input type="radio" name="type-choice" value={t} checked={type === t} onChange={() => { setType(t); setError(null); }} />
            <span>{ui.types[t]}</span>
          </label>
        ))}
      </fieldset>

      {(type === "correction" || type === "translation") && (
        <div className="field">
          <label htmlFor={f("section")}>{ui.section}</label>
          <select id={f("section")} name="section" value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="">{ui.sectionAny}</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
      )}

      {type === "tree" && (
        <fieldset className="form-group">
          <legend>{ui.person.heading}</legend>
          <div className="field">
            <label htmlFor={f("p_fullName")}>{ui.person.fullName} <span className="req">({ui.required})</span></label>
            <input id={f("p_fullName")} name="p_fullName" required maxLength={LIMITS.personField} aria-invalid={invalid("p_fullName")} aria-describedby={describedBy("p_fullName")} />
          </div>
          <fieldset className="field choice-row">
            <legend>{ui.person.living}</legend>
            {(["yes", "no", "unsure"] as const).map((v) => (
              <label key={v}>
                <input type="radio" name="p_living" value={v} checked={living === v} onChange={() => setLiving(v)} />
                {v === "yes" ? ui.person.livingYes : v === "no" ? ui.person.livingNo : ui.person.livingUnsure}
              </label>
            ))}
          </fieldset>
          {living !== "no" && (
            <>
              <p className="field-hint">{ui.person.livingNote}</p>
              <fieldset className="field choice-col">
                <legend>{ui.person.show}</legend>
                {([["name", ui.person.showName], ["year", ui.person.showYear], ["full", ui.person.showFull]] as const).map(([v, label], i) => (
                  <label key={v}><input type="radio" name="p_show" value={v} defaultChecked={i === 0} /> {label}</label>
                ))}
              </fieldset>
              <label className="check">
                <input type="checkbox" name="p_consent" value="yes" aria-invalid={invalid("p_consent")} aria-describedby={describedBy("p_consent")} />
                <span>{ui.person.consent}</span>
              </label>
            </>
          )}
          <div className="field-pair">
            <div className="field">
              <label htmlFor={f("p_born")}>{ui.person.born}</label>
              <input id={f("p_born")} name="p_born" maxLength={60} />
            </div>
            {living === "no" && (
              <div className="field">
                <label htmlFor={f("p_died")}>{ui.person.died}</label>
                <input id={f("p_died")} name="p_died" maxLength={60} />
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor={f("p_parents")}>{ui.person.parents} <span className="req">({ui.required})</span></label>
            <input id={f("p_parents")} name="p_parents" required maxLength={LIMITS.personField} aria-invalid={invalid("p_parents")} aria-describedby={describedBy("p_parents")} />
          </div>
          <div className="field">
            <label htmlFor={f("p_spouse")}>{ui.person.spouse}</label>
            <input id={f("p_spouse")} name="p_spouse" maxLength={LIMITS.personField} />
          </div>
          <div className="field">
            <label htmlFor={f("p_notes")}>{ui.person.notes}</label>
            <textarea id={f("p_notes")} name="p_notes" rows={3} maxLength={LIMITS.personNotes} />
          </div>
        </fieldset>
      )}

      {type === "translation" && (
        <div className="field">
          <label htmlFor={f("suggested")}>{ui.suggestedText} <span className="req">({ui.required})</span></label>
          <textarea id={f("suggested")} name="suggested" rows={7} required maxLength={LIMITS.suggested} aria-invalid={invalid("suggested")} aria-describedby={describedBy("suggested")} />
        </div>
      )}

      {(type === "photo" || type === "story") && (
        <div className="field">
          <label htmlFor={f("title")}>{ui.title}</label>
          <input id={f("title")} name="title" maxLength={LIMITS.title} aria-describedby={f("title-hint")} />
          <p className="field-hint" id={f("title-hint")}>{ui.titleHint}</p>
        </div>
      )}

      {showBody && (
        <div className="field">
          <label htmlFor={f("body")}>
            {ui.story}{bodyRequired && <> <span className="req">({ui.required})</span></>}
          </label>
          <textarea id={f("body")} name="body" rows={type === "tree" ? 3 : 7} maxLength={LIMITS.body} required={bodyRequired} aria-invalid={invalid("body")} aria-describedby={describedBy("body", true)} />
          <p className="field-hint" id={f("body-hint")}>{ui.storyHint}</p>
        </div>
      )}

      {type !== "translation" && (
        <div className="field">
          <span className="label" id={f("photos-label")}>
            {type === "photo"
              ? <>{ui.photos.replace(/\s*\(.*\)\s*$/, "")} <span className="req">({ui.required})</span></>
              : ui.photos}
          </span>
          <p className="field-hint" id={f("photos-hint")}>{ui.photosHint}</p>
          {photos.length > 0 && (
            <ul className="photo-list">
              {photos.map((p, i) => (
                <li key={p.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a blob */}
                  <img src={p.url} alt={`${ui.photoAlt} ${i + 1}`} />
                  <button type="button" className="btn-pill btn-quiet" aria-label={`${ui.removePhoto} ${i + 1}`} onClick={() => removePhoto(i)}>{ui.removePhoto}</button>
                </li>
              ))}
            </ul>
          )}
          {photos.length < LIMITS.photos && (
            <label className="btn-pill btn-quiet photo-pick">
              <input
                type="file" accept="image/*" multiple className="visually-hidden"
                aria-labelledby={f("photos-label")} aria-describedby={describedBy("photos", true)}
                onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }}
              />
              {busyPhotos ? "…" : "+ " + ui.photos.replace(/\s*\(.*\)\s*$/, "")}
            </label>
          )}
        </div>
      )}

      <fieldset className="form-group">
        <legend>{ui.yourDetails}</legend>
        <div className="field">
          <label htmlFor={f("name")}>{ui.name} <span className="req">({ui.required})</span></label>
          <input id={f("name")} name="name" required autoComplete="name" maxLength={LIMITS.name} aria-invalid={invalid("name")} aria-describedby={describedBy("name")} />
        </div>
        <div className="field">
          <label htmlFor={f("relationship")}>{ui.relationship}</label>
          <input id={f("relationship")} name="relationship" maxLength={LIMITS.relationship} aria-describedby={f("relationship-hint")} />
          <p className="field-hint" id={f("relationship-hint")}>{ui.relationshipHint}</p>
        </div>
        <p className="field-hint" id={f("contact-hint")}>{ui.contactHint}</p>
        <div className="field-pair">
          <div className="field">
            <label htmlFor={f("email")}>{ui.email}</label>
            <input id={f("email")} name="email" type="email" autoComplete="email" maxLength={LIMITS.email} aria-invalid={invalid("email")} aria-describedby={[f("contact-hint"), error?.field === "email" ? errId : ""].filter(Boolean).join(" ")} />
          </div>
          <div className="field">
            <label htmlFor={f("phone")}>{ui.phone}</label>
            <input id={f("phone")} name="phone" type="tel" autoComplete="tel" maxLength={LIMITS.phone} aria-invalid={invalid("phone")} aria-describedby={[f("contact-hint"), error?.field === "phone" ? errId : ""].filter(Boolean).join(" ")} />
          </div>
        </div>
      </fieldset>

      <label className="check">
        <input type="checkbox" name="rights" value="yes" aria-invalid={invalid("rights")} aria-describedby={describedBy("rights")} />
        <span>{ui.rights}</span>
      </label>

      <p className="field-hint privacy-note">{ui.privacy}</p>

      <div ref={captchaRef} className="captcha" />

      {error && (
        <p className="form-error" id={errId} role="alert" tabIndex={-1} ref={errorRef}>
          {ui.errors[error.code]}
        </p>
      )}

      <p className="form-actions">
        <button type="submit" className="btn-pill btn-ink" disabled={status === "sending" || busyPhotos}>
          {status === "sending" ? ui.sending : ui.submit}
        </button>
      </p>
    </form>
  );
}
