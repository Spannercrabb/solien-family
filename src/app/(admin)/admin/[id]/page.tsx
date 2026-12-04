import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminDb, BUCKET } from "@/lib/server-env";
import { requireAdmin } from "@/lib/admin-auth";
import { deleteSubmission, setStatus } from "../actions";
import { AdminBar, LANG_LABEL, SHOW_LABEL, STATUS_LABEL, TYPE_LABEL, when, type Row } from "../shared";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function DetailPage({ params }: PageProps<"/admin/[id]">) {
  return (
    <Suspense fallback={<main className="admin-main"><h1>Contribution</h1></main>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/[id]">["params"] }) {
  const email = await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const db = adminDb();
  const { data, error } = await db.from("submissions").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  const r = data as Row;
  const signed = r.photos.length ? await db.storage.from(BUCKET).createSignedUrls(r.photos.map((p) => p.path), 600) : { data: [] };
  const urlByPath = new Map((signed.data || []).map((s) => [s.path, s.signedUrl]));
  const p = r.person;
  const living = p && p.living !== "no";

  return (
    <>
      <AdminBar email={email} />
      <main className="admin-main detail">
        <p className="admin-back"><Link href="/admin">← All contributions</Link></p>
        <div className="admin-title">
          <h1>{r.type === "tree" && p ? p.fullName : r.title || TYPE_LABEL[r.type]}</h1>
          <p className="admin-sub">
            {TYPE_LABEL[r.type]} from {r.name}, {when(r.created_at).toLowerCase()} · <strong>{STATUS_LABEL[r.status]}</strong>
            {r.reviewed_by ? ` (by ${r.reviewed_by}, ${when(r.reviewed_at!).toLowerCase()})` : ""}
          </p>
        </div>

        <div className="detail-grid">
          <section className="panel detail-content" aria-labelledby="what">
            <h2 id="what">What they sent</h2>

            {r.photos.length > 0 && (
              <div className="detail-photos">
                {r.photos.map((p, i) => {
                  const u = urlByPath.get(p.path);
                  const alt = `Photo ${i + 1} of ${r.photos.length}`;
                  return u ? (
                    <a key={p.path} href={u} target="_blank" rel="noopener">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      <img src={u} alt={alt} width={p.width} height={p.height} />
                    </a>
                  ) : (
                    <p key={p.path} className="admin-error">{alt} couldn&rsquo;t be loaded. Refresh to try again.</p>
                  );
                })}
              </div>
            )}

            {p && (
              <dl className="kv">
                <dt>Full name</dt><dd>{p.fullName}</dd>
                <dt>Living</dt><dd>{p.living === "yes" ? "Yes" : p.living === "no" ? "No, passed away" : "Not sure"}</dd>
                {living && <><dt>May show</dt><dd>{SHOW_LABEL[p.show] ?? p.show}</dd></>}
                {living && <><dt>Permission</dt><dd>{p.consent ? "Confirmed by the sender" : "Not confirmed"}</dd></>}
                <dt>Born</dt><dd>{p.born || "—"}</dd>
                {!living && <><dt>Died</dt><dd>{p.died || "—"}</dd></>}
                <dt>Parents</dt><dd>{p.parents}</dd>
                <dt>Spouse</dt><dd>{p.spouse || "—"}</dd>
                {p.notes && <><dt>Notes</dt><dd className="prose">{p.notes}</dd></>}
              </dl>
            )}

            {r.section && <p className="meta-line">About the section: <strong>{r.section}</strong> ({LANG_LABEL[r.locale] ?? r.locale} page)</p>}
            {r.suggested_text && (<><h3>Suggested wording ({LANG_LABEL[r.locale] ?? r.locale})</h3><p className="prose">{r.suggested_text}</p></>)}
            {r.body && (<><h3>{r.type === "tree" ? "More about them" : "In their words"}</h3><p className="prose">{r.body}</p></>)}
          </section>

          <aside className="detail-side">
            <section className="panel" aria-labelledby="who">
              <h2 id="who">Sender</h2>
              <dl className="kv">
                <dt>Name</dt><dd>{r.name}</dd>
                <dt>Connection</dt><dd>{r.relationship || "—"}</dd>
                <dt>Email</dt><dd>{r.email ? <a href={`mailto:${encodeURIComponent(r.email).replace("%40", "@")}`}>{r.email}</a> : "—"}</dd>
                <dt>Phone</dt><dd>{r.phone ? <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a> : "—"}</dd>
                <dt>Language</dt><dd>{LANG_LABEL[r.locale] ?? r.locale}</dd>
              </dl>
            </section>

            <section className="panel" aria-labelledby="decide">
              <h2 id="decide">Decision</h2>
              <form action={setStatus} className="decide">
                <input type="hidden" name="id" value={r.id} />
                <label htmlFor="note">Note for the other admins (optional)</label>
                <textarea id="note" name="note" rows={3} maxLength={2000} defaultValue={r.review_note ?? ""} />
                <div className="decide-buttons">
                  {r.status !== "approved" && <button name="status" value="approved" className="a-btn a-primary">Approve</button>}
                  {r.status !== "rejected" && <button name="status" value="rejected" className="a-btn">Don&rsquo;t use</button>}
                  {r.status === "approved" && <button name="status" value="added" className="a-btn a-primary">Mark as on the site</button>}
                  {r.status !== "pending" && <button name="status" value="pending" className="a-btn">Back to waiting</button>}
                </div>
                <p className="admin-hint">Approving doesn&rsquo;t publish anything. Approved items are added to the site by hand (ask Saul), then marked &ldquo;on the site&rdquo;.</p>
              </form>
            </section>

            <details className="panel danger">
              <summary>Delete permanently</summary>
              <form action={deleteSubmission}>
                <input type="hidden" name="id" value={r.id} />
                <label className="check"><input type="checkbox" name="confirm" value="yes" required /> Delete this contribution and its photos. This can&rsquo;t be undone.</label>
                <button type="submit" className="a-btn a-danger">Delete</button>
              </form>
            </details>
          </aside>
        </div>
      </main>
    </>
  );
}
