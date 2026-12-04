import Link from "next/link";
import { signOut } from "./actions";

export type Row = {
  id: string;
  created_at: string;
  type: "photo" | "story" | "tree" | "correction" | "translation";
  locale: string;
  section: string | null;
  status: "pending" | "approved" | "rejected" | "added";
  name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  body: string | null;
  suggested_text: string | null;
  person: {
    fullName: string; living: string; show: string; consent: boolean;
    born: string; died: string; parents: string; spouse: string; notes: string;
  } | null;
  photos: { path: string; bytes: number; width: number; height: number }[];
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
};

export const TYPE_LABEL: Record<Row["type"], string> = {
  photo: "Photo",
  story: "Story",
  tree: "Tree request",
  correction: "Correction",
  translation: "Better wording",
};

export const STATUS_LABEL: Record<Row["status"], string> = {
  pending: "Waiting for review",
  approved: "Approved, to add",
  added: "On the site",
  rejected: "Not used",
};

export const LANG_LABEL: Record<string, string> = { en: "English", tpi: "Tok Pisin", ho: "Hiri Motu", id: "Indonesian" };

export const SHOW_LABEL: Record<string, string> = {
  name: "name only",
  year: "name and birth year",
  full: "name, birth date and place",
};

export function when(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400e3);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Brisbane" });
}

export function AdminBar({ email }: { email: string }) {
  return (
    <header className="admin-bar">
      <Link href="/admin" className="admin-mark">Solien Besena <span>contributions</span></Link>
      <div className="admin-bar-right">
        <a href="/" target="_blank" rel="noopener">View site</a>
        <span className="admin-who">{email}</span>
        <form action={signOut}><button type="submit" className="a-link">Sign out</button></form>
      </div>
    </header>
  );
}
