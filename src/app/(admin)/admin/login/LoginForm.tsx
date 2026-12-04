"use client";

import { useActionState } from "react";
import { signIn } from "../actions";
import { TurnstileBox } from "@/components/TurnstileBox";

export function LoginForm({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="admin-form">
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {/* A used token can't be reused: re-render the check after every failed attempt. */}
      <TurnstileBox siteKey={turnstileSiteKey} action="admin_login" lang="en" resetKey={state} />
      {state?.error && <p className="admin-error" role="alert">{state.error}</p>}
      <button type="submit" className="a-btn a-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
