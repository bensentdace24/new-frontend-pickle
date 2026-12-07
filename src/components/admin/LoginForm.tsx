"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Activity } from "lucide-react";
import Link from "next/link";

export default function LoginForm({ message }: { message?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(message ?? "");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Unable to sign in.");
      }
      window.location.assign("/admin");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#DDF3E5_0%,_transparent_48%),radial-gradient(ellipse_at_bottom_right,_#E7F5AE_0%,_#F4F8F2_42%,_#F8FAF8_100%)] px-4 py-10 text-slate-900">
      <div aria-hidden="true" className="pointer-events-none absolute inset-6 rounded-[2rem] border border-emerald-900/10 sm:inset-10" />
      <section className="relative w-full max-w-md rounded-3xl border border-emerald-900/10 bg-white/95 p-7 shadow-xl shadow-emerald-950/10 backdrop-blur sm:p-9">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173D2F] text-white shadow-md shadow-emerald-950/15">
            <Activity className="h-5 w-5 text-[#D8F36A]" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">MJ Pickle Hub</p>
            <h1 className="text-xl font-extrabold tracking-tight">Staff sign in</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-6 text-slate-500">
          Sign in with your pickleball queue staff account to open the court dashboard.
        </p>

        <Link
          href="/player"
          className="mb-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-emerald-800/20 bg-emerald-50 px-4 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Register or check in as a player
        </Link>

        <form className="space-y-4" onSubmit={submit}>
          <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
            Email
            <input
              autoComplete="username"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-normal outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
            Password
            <input
              autoComplete="current-password"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-normal outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </p>
          )}

          <button
            className="w-full rounded-xl bg-[#173D2F] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#23563F] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
