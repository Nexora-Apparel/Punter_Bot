"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: signInError } = await authClient.signIn.email({ email, password });
      if (signInError) throw new Error(signInError.message);
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }


  async function sendMagicLink() {
    if (!email.trim()) {
      setError("Enter the owner email address first.");
      return;
    }
    setLinkBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: linkError } = await authClient.signIn.magicLink({
        email: email.trim(),
        callbackURL: "/"
      });
      if (linkError) throw new Error(linkError.message);
      setNotice("If this is the configured owner account, a sign-in link has been sent. It expires in 15 minutes.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to send a sign-in link. Try again.");
    } finally {
      setLinkBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">PRIVATE FOOTBALL ANALYTICS</p>
        <h1>PUNTER AI</h1>
        <h2>Owner sign in</h2>
        <p className="auth-copy">Access is restricted to the configured PUNTER AI owner account.</p>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          {error ? <p className="auth-error" role="alert">{error}</p> : null}
          {notice ? <p className="auth-copy" role="status">{notice}</p> : null}
          <button type="submit" disabled={busy || linkBusy}>{busy ? "Signing in…" : "Sign in with password"}</button>
          <button type="button" disabled={busy || linkBusy || !email.trim()} onClick={sendMagicLink}>
            {linkBusy ? "Sending secure link…" : "Email me a secure sign-in link"}
          </button>
        </form>
      </section>
    </main>
  );
}
