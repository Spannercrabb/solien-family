"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminDb, BUCKET } from "@/lib/server-env";
import { authClient, requireAdmin } from "@/lib/admin-auth";
import { headers } from "next/headers";
import { verifyTurnstile } from "@/lib/turnstile";

const STATUSES = ["pending", "approved", "rejected", "added"] as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function signIn(_prev: { error?: string } | undefined, form: FormData) {
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  if (!email || !password) return { error: "Enter your email and password." };
  // Bot check first, so nobody can script password guesses or burn the shared
  // sign-in rate limit (every sign-in reaches Supabase from Vercel's addresses).
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  if (!(await verifyTurnstile(String(form.get("cf-turnstile-response") || ""), ip, "admin_login"))) {
    return { error: "Please complete the check that you're not a robot, then try again." };
  }
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "That email and password don't match an admin account." };
  // Signed in but not on the list: sign straight back out.
  const allowed = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase());
  if (!allowed.includes(email)) {
    await supabase.auth.signOut();
    return { error: "That email and password don't match an admin account." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function setStatus(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") || "");
  const status = String(form.get("status") || "") as (typeof STATUSES)[number];
  const note = String(form.get("note") || "").trim().slice(0, 2000);
  if (!UUID_RE.test(id) || !STATUSES.includes(status)) throw new Error("Bad request");
  const { error } = await adminDb()
    .from("submissions")
    .update({ status, reviewed_by: admin, reviewed_at: new Date().toISOString(), review_note: note || null })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin");
  redirect(`/admin/${id}`);
}

/** Permanently remove a submission and its photos (privacy requests, spam). */
export async function deleteSubmission(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") || "");
  if (!UUID_RE.test(id) || form.get("confirm") !== "yes") throw new Error("Bad request");
  const db = adminDb();
  const { data, error } = await db.from("submissions").select("photos").eq("id", id).single();
  if (error) throw error;
  const paths = ((data?.photos as { path: string }[]) || []).map((p) => p.path);
  if (paths.length) {
    const rm = await db.storage.from(BUCKET).remove(paths);
    if (rm.error) throw rm.error;
  }
  const del = await db.from("submissions").delete().eq("id", id);
  if (del.error) throw del.error;
  revalidatePath("/admin");
  redirect("/admin");
}
