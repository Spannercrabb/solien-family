"use client";

import { useActionState, useState, useTransition } from "react";
import { startEnroll, verifyCode, type EnrollState } from "./actions";

export function MfaForm({ factorId }: { factorId: string | null }) {
  const [enroll, setEnroll] = useState<EnrollState | null>(null);
  const [starting, start] = useTransition();
  const [state, action, pending] = useActionState(verifyCode, undefined);
  const id = factorId ?? enroll?.factorId ?? null;

  if (!id) {
    return (
      <div className="admin-form">
        {enroll?.error && <p className="admin-error" role="alert">{enroll.error}</p>}
        <button type="button" className="a-btn a-primary" disabled={starting} onClick={() => start(async () => setEnroll(await startEnroll()))}>
          {starting ? "Starting…" : "Set up the authenticator app"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="admin-form">
      {enroll?.qr && (
        <div className="mfa-setup">
          <p>Scan this with your authenticator app:</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- generated QR code (data URL) */}
          <img src={enroll.qr} alt="QR code for your authenticator app" width={200} height={200} />
          <details>
            <summary>Can&rsquo;t scan it? Enter this key instead</summary>
            <code className="mfa-secret">{enroll.secret}</code>
          </details>
        </div>
      )}
      <input type="hidden" name="factorId" value={id} />
      <label htmlFor="code">6-digit code</label>
      <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus />
      {state?.error && <p className="admin-error" role="alert">{state.error}</p>}
      <button type="submit" className="a-btn a-primary" disabled={pending}>{pending ? "Checking…" : "Continue"}</button>
    </form>
  );
}
