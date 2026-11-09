"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
    if (res.ok) { router.push("/admin"); router.refresh(); return; }
    const data = await res.json().catch(() => ({}));
    setError(data.error || "Could not sign in.");
    setBusy(false);
  }

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-sand px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7 shadow-soft">
        <div><div className="eyebrow">Company A</div><h1 className="mt-1 font-serif text-3xl">Staff sign in</h1></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" inputMode="email" className="field" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" className="field" required /></div>
        {error && <div className="alert alert-err" role="alert">{error}</div>}
        <button className="btn w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
