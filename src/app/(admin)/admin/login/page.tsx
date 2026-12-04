import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="admin-login">
      <p className="admin-mark">Solien Besena</p>
      <h1>Family admin sign-in</h1>
      <p className="admin-sub">For reviewing the photos, stories and tree requests sent through solien.me.</p>
      <Suspense fallback={null}>
        <LockedNote searchParams={searchParams} />
      </Suspense>
      <LoginForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""} />
    </main>
  );
}

async function LockedNote({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  if (sp.locked !== "1") return null;
  return (
    <p className="admin-error" role="alert">
      Too many wrong codes. Sign-in is paused for 15 minutes, and Dom has been alerted.
    </p>
  );
}
