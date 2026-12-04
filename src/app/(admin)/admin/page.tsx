import { Suspense } from "react";
import { adminDb, BUCKET } from "@/lib/server-env";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminBar, LANG_LABEL, STATUS_LABEL, TYPE_LABEL, when, type Row } from "./shared";

const TABS: Row["status"][] = ["pending", "approved", "added", "rejected"];

export default function QueuePage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<main className="admin-main"><h1>Contributions</h1></main>}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const email = await requireAdmin();
  const sp = await searchParams;
  const tab = (TABS as string[]).includes(String(sp.status)) ? (sp.status as Row["status"]) : "pending";
  const db = adminDb();

  const [list, ...counts] = await Promise.all([
    db.from("submissions")
      .select("id, created_at, type, locale, section, status, name, relationship, title, body, suggested_text, person, photos")
      .eq("status", tab)
      .order("created_at", { ascending: tab === "pending" })
      .limit(100),
    ...TABS.map((s) => db.from("submissions").select("id", { count: "exact", head: true }).eq("status", s)),
  ]);

  if (list.error) {
    return (
      <>
        <AdminBar email={email} />
        <main className="admin-main">
          <h1>Contributions</h1>
          <p className="admin-error">Couldn&rsquo;t load the contributions. Refresh the page to try again.</p>
        </main>
      </>
    );
  }

  const rows = (list.data || []) as Row[];
  const thumbs = rows.flatMap((r) => (r.photos[0] ? [r.photos[0].path] : []));
  const signed = thumbs.length ? await db.storage.from(BUCKET).createSignedUrls(thumbs, 600) : { data: [] };
  const thumbUrl = new Map((signed.data || []).map((s) => [s.path, s.signedUrl]));
  const waiting = counts[0].count ?? 0;
  const oldest = tab === "pending" && rows[0] ? when(rows[0].created_at).toLowerCase() : null;

  return (
    <>
      <AdminBar email={email} />
      <main className="admin-main">
        <div className="admin-title">
          <h1>Contributions</h1>
          <p className="admin-sub">
            {waiting === 0
              ? "Nothing is waiting for review."
              : `${waiting} waiting for review${oldest ? `, the oldest sent ${oldest}` : ""}.`}
          </p>
        </div>

        <nav className="admin-tabs" aria-label="Filter by status">
          {TABS.map((s, i) => (
            <a key={s} href={s === "pending" ? "/admin" : `/admin?status=${s}`} aria-current={s === tab ? "page" : undefined}>
              {STATUS_LABEL[s]} <span className="count">{counts[i].count ?? 0}</span>
            </a>
          ))}
        </nav>

        {rows.length === 0 ? (
          <p className="admin-empty">
            {tab === "pending" ? "Nothing waiting. New contributions show up here, and Dom gets a phone alert." : `Nothing marked “${STATUS_LABEL[tab]}”.`}
          </p>
        ) : (
          <ul className="queue">
            {rows.map((r) => {
              const headline =
                r.type === "tree" && r.person ? r.person.fullName
                : r.title || (r.body || r.suggested_text || "").slice(0, 90) || TYPE_LABEL[r.type];
              const thumb = r.photos[0] ? thumbUrl.get(r.photos[0].path) : undefined;
              return (
                <li key={r.id}>
                  <a href={`/admin/${r.id}`} className="queue-row">
                    <span className="queue-media">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                        <img src={thumb} alt="" width={56} height={56} loading="lazy" decoding="async" />
                      ) : (
                        <span className={`queue-glyph t-${r.type}`} aria-hidden="true">{TYPE_LABEL[r.type][0]}</span>
                      )}
                    </span>
                    <span className="queue-text">
                      <span className="queue-line1">
                        <span className="queue-headline">{headline}</span>
                        <span className={`chip t-${r.type}`}>{TYPE_LABEL[r.type]}</span>
                      </span>
                      <span className="queue-line2">
                        From {r.name}
                        {r.relationship ? ` · ${r.relationship}` : ""}
                        {r.photos.length > 1 ? ` · ${r.photos.length} photos` : ""}
                        {r.locale !== "en" ? ` · sent in ${LANG_LABEL[r.locale] ?? r.locale}` : ""}
                        {r.type === "tree" && r.person && r.person.living !== "no" ? ` · living, show ${r.person.show === "name" ? "name only" : r.person.show === "year" ? "name + year" : "full details"}` : ""}
                      </span>
                    </span>
                    <span className="queue-date">{when(r.created_at)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
