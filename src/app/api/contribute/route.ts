import { createHash, randomUUID } from "node:crypto";
import { adminDb, BUCKET, env } from "@/lib/server-env";
import { verifyTurnstile } from "@/lib/turnstile";
import { sanitizeJpeg } from "@/lib/jpeg";
import { isLocale } from "@/lib/locales";
import {
  EMAIL_RE, LIMITS, LIVING, PHONE_RE, SECTION_RE, SHOW_LEVELS, TYPES,
  type PersonRequest, type SubmissionType,
} from "@/lib/submission";

// POST /api/contribute: one multipart request per contribution (fields + up to
// five already-shrunk JPEGs). Nothing is published: rows land as 'pending' for a
// family admin. Errors come back as { error: <code> } so the form can show the
// message in the reader's own language.

type Fail = { status: number; code: string };
const fail = (status: number, code: string): Fail => ({ status, code });

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function text(form: FormData, key: string, max: number): string {
  const v = form.get(key);
  if (typeof v !== "string") return "";
  return v.replace(/\u0000/g, "").trim().slice(0, max + 1);
}

function clientIp(req: Request): string | null {
  return req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

export async function POST(req: Request) {
  const started = Date.now();
  try {
    // Same-origin only (the form is on this site).
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) return json({ error: "generic" }, 403);

    const len = Number(req.headers.get("content-length") || 0);
    if (len > LIMITS.totalBytes + 200_000) return json({ error: "tooBig" }, 413);

    const form = await req.formData();
    const ip = clientIp(req);

    if (!(await verifyTurnstile(text(form, "cf-turnstile-response", 2048), ip))) {
      return json({ error: "captcha" }, 400);
    }

    const parsed = parse(form);
    if ("code" in parsed) return json({ error: parsed.code }, parsed.status);

    const db = adminDb();

    // Rate limit per (salted, hashed) address. Generous on purpose: PNG mobile
    // carriers put many customers behind one shared address, and Turnstile is the
    // bot gate. This only stops a runaway loop or a determined flood.
    const ipHash = ip ? createHash("sha256").update(env.ipHashSalt + ip).digest("hex") : null;
    if (ipHash) {
      const since = (ms: number) => new Date(Date.now() - ms).toISOString();
      const [hour, day] = await Promise.all([
        db.from("submissions").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since(3600e3)),
        db.from("submissions").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since(86400e3)),
      ]);
      if (hour.error || day.error) throw hour.error || day.error;
      if ((hour.count ?? 0) >= 30 || (day.count ?? 0) >= 100) return json({ error: "rateLimited" }, 429);
    }

    // Photos: check and clean every file before anything is stored.
    const files = form.getAll("photos").filter((f): f is File => typeof f !== "string" && f.size > 0);
    if (files.length > LIMITS.photos) return json({ error: "tooManyPhotos" }, 400);
    if (parsed.type === "translation" && files.length > 0) return json({ error: "generic" }, 400);
    if (parsed.type === "photo" && files.length === 0) return json({ error: "required", field: "photos" }, 400);
    let total = 0;
    const clean: { bytes: Uint8Array; width: number; height: number }[] = [];
    for (const f of files) {
      if (f.size > LIMITS.photoBytes) return json({ error: "tooBig" }, 413);
      total += f.size;
      if (total > LIMITS.totalBytes) return json({ error: "tooBig" }, 413);
      const info = await sanitizeJpeg(new Uint8Array(await f.arrayBuffer()));
      if (!info) return json({ error: "notImage" }, 400);
      if (Math.max(info.width, info.height) > LIMITS.photoMaxSide * 1.25) return json({ error: "tooBig" }, 413);
      clean.push(info);
    }

    const id = randomUUID();
    const photos: { path: string; bytes: number; width: number; height: number }[] = [];
    for (const [n, p] of clean.entries()) {
      const path = `${id}/${n + 1}.jpg`;
      const up = await db.storage.from(BUCKET).upload(path, p.bytes, { contentType: "image/jpeg", upsert: false });
      if (up.error) {
        await db.storage.from(BUCKET).remove(photos.map((x) => x.path));
        throw up.error;
      }
      photos.push({ path, bytes: p.bytes.length, width: p.width, height: p.height });
    }

    const ins = await db.from("submissions").insert({
      id,
      type: parsed.type,
      locale: parsed.locale,
      section: parsed.section,
      name: parsed.name,
      relationship: parsed.relationship || null,
      email: parsed.email || null,
      phone: parsed.phone || null,
      title: parsed.title || null,
      body: parsed.body || null,
      suggested_text: parsed.suggested || null,
      person: parsed.person,
      photos,
      rights_confirmed: true,
      ip_hash: ipHash,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 400),
    });
    if (ins.error) {
      await db.storage.from(BUCKET).remove(photos.map((x) => x.path));
      throw ins.error;
    }

    console.log(JSON.stringify({ event: "contribution.received", id, type: parsed.type, locale: parsed.locale, photos: photos.length, ms: Date.now() - started }));
    return json({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ event: "contribution.failed", error: err instanceof Error ? err.message : String(err), ms: Date.now() - started }));
    return json({ error: "generic" }, 500);
  }
}

type Parsed = {
  type: SubmissionType;
  locale: string;
  section: string | null;
  name: string;
  relationship: string;
  email: string;
  phone: string;
  title: string;
  body: string;
  suggested: string;
  person: (PersonRequest & { show: string }) | null;
};

function parse(form: FormData): Parsed | (Fail & { field?: string }) {
  const type = text(form, "type", 20) as SubmissionType;
  if (!TYPES.includes(type)) return fail(400, "generic");
  const locale = text(form, "locale", 5);
  if (!isLocale(locale)) return fail(400, "generic");
  const sectionRaw = text(form, "section", 40);
  const section = sectionRaw && SECTION_RE.test(sectionRaw) ? sectionRaw : null;

  const tooLong = (v: string, max: number) => v.length > max;
  const name = text(form, "name", LIMITS.name);
  const relationship = text(form, "relationship", LIMITS.relationship);
  const email = text(form, "email", LIMITS.email);
  const phone = text(form, "phone", LIMITS.phone);
  const title = text(form, "title", LIMITS.title);
  const body = text(form, "body", LIMITS.body);
  const suggested = text(form, "suggested", LIMITS.suggested);

  if (!name) return { ...fail(400, "required"), field: "name" };
  for (const [v, max] of [[name, LIMITS.name], [relationship, LIMITS.relationship], [email, LIMITS.email], [phone, LIMITS.phone], [title, LIMITS.title], [body, LIMITS.body], [suggested, LIMITS.suggested]] as const) {
    if (tooLong(v, max)) return fail(400, "generic");
  }
  if (!email && !phone) return { ...fail(400, "contact"), field: "email" };
  if (email && !EMAIL_RE.test(email)) return { ...fail(400, "required"), field: "email" };
  if (phone && !PHONE_RE.test(phone)) return { ...fail(400, "required"), field: "phone" };
  if (form.get("rights") !== "yes") return { ...fail(400, "rights"), field: "rights" };

  if ((type === "story" || type === "correction") && !body) return { ...fail(400, "required"), field: "body" };
  if (type === "translation" && !suggested) return { ...fail(400, "required"), field: "suggested" };

  let person: Parsed["person"] = null;
  if (type === "tree") {
    const living = text(form, "p_living", 10) as PersonRequest["living"];
    const show = text(form, "p_show", 10) as PersonRequest["show"];
    const p: PersonRequest = {
      fullName: text(form, "p_fullName", LIMITS.personField),
      living: LIVING.includes(living) ? living : "unsure",
      show: SHOW_LEVELS.includes(show) ? show : "name",
      consent: form.get("p_consent") === "yes",
      born: text(form, "p_born", 60),
      died: text(form, "p_died", 60),
      parents: text(form, "p_parents", LIMITS.personField),
      spouse: text(form, "p_spouse", LIMITS.personField),
      notes: text(form, "p_notes", LIMITS.personNotes),
    };
    if (!p.fullName) return { ...fail(400, "required"), field: "p_fullName" };
    if (!p.parents) return { ...fail(400, "required"), field: "p_parents" };
    if (p.living !== "no" && !p.consent) return { ...fail(400, "consent"), field: "p_consent" };
    if (p.living !== "no") p.died = "";
    person = p;
  }

  return { type, locale, section, name, relationship, email, phone, title, body, suggested, person };
}
