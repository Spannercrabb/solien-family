import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="admin-login">
      <p className="admin-mark">Solien Besena</p>
      <h1>Family admin sign-in</h1>
      <p className="admin-sub">For reviewing the photos, stories and tree requests sent through solien.me.</p>
      <LoginForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""} />
    </main>
  );
}
