"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Activity, ArrowRight, CircleHelp } from "lucide-react";
import { playerApi } from "@/services/api";
import type { MatchType, PlayerSelfRegistration } from "@/types/pickleball";

export default function PlayerRegistrationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [skillLevel, setSkillLevel] = useState<PlayerSelfRegistration["skill_level"]>("beginner");
  const [matchType, setMatchType] = useState<MatchType>("any");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const registration = await playerApi.selfRegister({
        name: name.trim(),
        phone: phone.trim() || undefined,
        skill_level: skillLevel,
        match_type: matchType,
      });

      if (!registration.player?.qr_token) {
        throw new Error("Registration went through, but the status link was missing. Please ask staff for help.");
      }

      router.push(`/player/status/${encodeURIComponent(registration.player.qr_token)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit your registration.");
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#DDF3E5_0%,_transparent_48%),radial-gradient(ellipse_at_bottom_right,_#E7F5AE_0%,_#F4F8F2_42%,_#F8FAF8_100%)] px-4 py-8 text-slate-900 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-5 rounded-[2rem] border border-emerald-900/10 sm:inset-10" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white shadow-2xl shadow-emerald-950/10 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="flex flex-col justify-between bg-[#173D2F] p-7 text-white sm:p-10 lg:p-12">
          <div>
            <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D8F36A]">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D8F36A] text-[#173D2F]">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-extrabold tracking-wide">MJ Pickle Hub</span>
            </Link>

            <p className="mt-10 text-xs font-bold uppercase tracking-[0.2em] text-[#D8F36A]">Your next game starts here</p>
            <h1 className="mt-3 max-w-md text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Get in line.<br />Get on court.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-emerald-50/80">
              Register for a spot at the club. Staff will approve your request, then you can follow your place in line and estimated wait here.
            </p>
          </div>

          <div className="mt-10 flex items-start gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-sm leading-6 text-emerald-50/85">
            <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-[#D8F36A]" aria-hidden="true" />
            <p>Your status link is private to you. Save it so you can come back and check your spot.</p>
          </div>
        </section>

        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Player registration</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Join today’s queue</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Tell us who you are and what kind of game you want.</p>
          </div>

          <form className="space-y-5" onSubmit={submit}>
            <label className="block space-y-2 text-sm font-semibold text-slate-800">
              Full name <span className="text-rose-600" aria-hidden="true">*</span>
              <input
                autoComplete="name"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={255}
                placeholder="Your name"
                required
              />
            </label>

            <label className="block space-y-2 text-sm font-semibold text-slate-800">
              Phone number <span className="font-normal text-slate-500">(optional)</span>
              <input
                autoComplete="tel"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={30}
                placeholder="09XX XXX XXXX"
              />
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block space-y-2 text-sm font-semibold text-slate-800">
                Skill level
                <select
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                  value={skillLevel}
                  onChange={(event) => setSkillLevel(event.target.value as PlayerSelfRegistration["skill_level"])}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>

              <label className="block space-y-2 text-sm font-semibold text-slate-800">
                Game type
                <select
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                  value={matchType}
                  onChange={(event) => setMatchType(event.target.value as MatchType)}
                >
                  <option value="any">Any game</option>
                  <option value="singles">Singles</option>
                  <option value="doubles">Doubles</option>
                </select>
              </label>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">
                {error}
              </p>
            )}

            <button
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173D2F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#23563F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={submitting || name.trim().length === 0}
            >
              {submitting ? "Sending registration…" : "Register for the queue"}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Staff member? <Link href="/admin" className="font-bold text-emerald-800 underline-offset-4 hover:underline">Staff sign in</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
