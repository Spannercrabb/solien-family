import { Suspense } from "react";
import { redirect } from "next/navigation";
import { adminSession, authClient } from "@/lib/admin-auth";
import { signOut } from "../actions";
import { MfaForm } from "./MfaForm";

export default function MfaPage() {
  return (
    <main className="admin-login">
      <p className="admin-mark">Solien Besena</p>
      <h1>Second step</h1>
      <Suspense fallback={null}>
        <Step />
      </Suspense>
    </main>
  );
}

async function Step() {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "ok") redirect("/admin");
  const supabase = await authClient();
  const factors = await supabase.auth.mfa.listFactors();
  const verified = factors.data?.totp[0];
  return (
    <>
      <p className="admin-sub">
        {verified
          ? "Enter the 6-digit code from your authenticator app."
          : "Admins see family members' contact details, so the admin needs a second step: a 6-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password or similar). Set it up once; after that it asks for the code each time you sign in."}
      </p>
      <MfaForm factorId={verified?.id ?? null} />
      <form action={signOut} className="mfa-out"><button type="submit" className="a-link">Sign out</button></form>
    </>
  );
}
