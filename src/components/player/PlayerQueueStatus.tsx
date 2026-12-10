"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock3, RefreshCw, UsersRound } from "lucide-react";
import { playerApi } from "@/services/api";
import type { PlayerQueueStatus as PlayerQueueStatusData } from "@/types/pickleball";
import { MiniPickleballCourt, type MiniCourtPlayer } from "@/components/court/MiniPickleballCourt";

const REFRESH_MS = 15_000;

function playersForMiniCourt(court: PlayerQueueStatusData["active_courts"][number]): MiniCourtPlayer[] {
  return [
    ...court.active_game.team_a.players.map((player, index) => ({
      id: index + 1,
      player_id: player.id,
      side: 0 as const,
      player: { ...player, wins: 0, losses: 0 },
    })),
    ...court.active_game.team_b.players.map((player, index) => ({
      id: court.active_game.team_a.players.length + index + 1,
      player_id: player.id,
      side: 1 as const,
      player: { ...player, wins: 0, losses: 0 },
    })),
  ];
}

function formatWait(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "Not available yet";
  if (minutes <= 0) return "Less than a minute";
  return `About ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

function getStatusMessage(status: NonNullable<PlayerQueueStatusData["queue"]>["status"]): {
  title: string;
  description: string;
} {
  switch (status) {
    case "pending":
      return {
        title: "Waiting for staff approval",
        description: "Your registration is with the front desk. Your queue spot and estimated wait will appear here as soon as staff approves you.",
      };
    case "called":
      return {
        title: "You’re up next",
        description: "Please check in with the front desk and get ready for your court.",
      };
    case "playing":
      return {
        title: "You’re on court",
        description: "Your match is in progress. Enjoy the game!",
      };
    case "completed":
      return {
        title: "Match complete",
        description: "Your queue session is complete. Register again whenever you’re ready for another game.",
      };
    case "cancelled":
      return {
        title: "Registration is no longer active",
        description: "Please contact the front desk if you still need a place in the queue.",
      };
    case "waiting":
    default:
      return {
        title: "You’re in the queue",
        description: "We’ll keep your spot and estimated wait up to date while you wait.",
      };
  }
}

export default function PlayerQueueStatus({ token }: { token: string }) {
  const [status, setStatus] = useState<PlayerQueueStatusData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadStatus(isInitial = false) {
      if (!isInitial && active) setRefreshing(true);
      try {
        const nextStatus = await playerApi.status(token);
        if (!active) return;
        setStatus(nextStatus);
        setError(null);
        setLastUpdated(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      } catch (loadError) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Could not refresh your queue status.");
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    void loadStatus(true);
    const interval = window.setInterval(() => void loadStatus(), REFRESH_MS);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [token, refreshKey]);

  const queue = status?.queue;
  const state = queue ? getStatusMessage(queue.status) : null;
  const estimatedWait = queue?.estimated_minutes ?? status?.matchup?.estimated_minutes;
  const courtName = queue?.game?.court?.name;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#DDF3E5_0%,_transparent_48%),radial-gradient(ellipse_at_bottom_right,_#E7F5AE_0%,_#F4F8F2_42%,_#F8FAF8_100%)] px-4 py-8 text-slate-900 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-5 rounded-[2rem] border border-emerald-900/10 sm:inset-10" />

      <section className="relative w-full max-w-2xl rounded-[2rem] border border-emerald-950/10 bg-white p-6 shadow-2xl shadow-emerald-950/10 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <Link href="/player" className="inline-flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173D2F] text-[#D8F36A]">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-extrabold tracking-wide text-slate-950">MJ Pickle Hub</span>
              <span className="block text-xs text-slate-500">Player queue status</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={refreshing || loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-900/15 px-4 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </header>

        {loading ? (
          <div className="py-16 text-center" role="status" aria-live="polite">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
              <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">Loading your queue status…</p>
          </div>
        ) : error && !status ? (
          <div className="py-10 text-center">
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">{error}</p>
            <button type="button" onClick={() => setRefreshKey((value) => value + 1)} className="mt-5 min-h-11 rounded-xl bg-[#173D2F] px-5 text-sm font-bold text-white hover:bg-[#23563F]">Try again</button>
          </div>
        ) : status ? (
          <div className="pt-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Welcome, {status.player.name}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {state?.title ?? "No active queue spot"}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
              {state?.description ?? "There isn’t an active registration connected to this link. You can register again or ask the front desk for help."}
            </p>

            {queue && (
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {queue.status === "pending" ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:col-span-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Approval needed</p>
                    <p className="mt-2 text-sm leading-6 text-amber-950">You’ll receive a queue number and estimate after staff approves your registration.</p>
                  </div>
                ) : queue.status === "playing" ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:col-span-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Current court</p>
                    <p className="mt-2 text-2xl font-extrabold text-emerald-950">{courtName ?? "Court assignment in progress"}</p>
                  </div>
                ) : queue.status === "completed" || queue.status === "cancelled" ? null : (
                  <>
                    <div className="rounded-2xl border border-emerald-900/10 bg-[#F4F8F2] p-5">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <UsersRound className="h-4 w-4" aria-hidden="true" />
                        <p className="text-xs font-bold uppercase tracking-wider">Your place</p>
                      </div>
                      <p className="mt-3 font-mono text-5xl font-extrabold tabular-nums text-[#173D2F]">
                        {queue.position ? `#${queue.position}` : "—"}
                      </p>
                      {queue.queue_number && <p className="mt-1 text-sm text-slate-600">Queue ticket #{queue.queue_number}</p>}
                    </div>
                    <div className="rounded-2xl border border-emerald-900/10 bg-[#F4F8F2] p-5">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <Clock3 className="h-4 w-4" aria-hidden="true" />
                        <p className="text-xs font-bold uppercase tracking-wider">Estimated wait</p>
                      </div>
                      <p className="mt-3 text-2xl font-extrabold text-[#173D2F]">{formatWait(estimatedWait)}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">This is an estimate and may change as courts and matches change.</p>
                    </div>
                  </>
                )}
              </div>
            )}

            {queue && queue.status !== "pending" && (
              <section className="mt-8" aria-labelledby="live-courts-heading">
                <div className="mb-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Live at the club</p>
                  <h2 id="live-courts-heading" className="mt-1 text-xl font-extrabold text-slate-950">Courts in play</h2>
                  <p className="mt-1 text-sm text-slate-600">Watch the active rallies while you wait for your turn.</p>
                </div>
                {status.active_courts.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {status.active_courts.map((court) => {
                      const players = playersForMiniCourt(court);
                      const sideA = court.active_game.team_a.players;
                      const sideB = court.active_game.team_b.players;
                      const isSingles = sideA.length === 1 && sideB.length === 1;

                      return (
                        <article key={court.id} className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <h3 className="truncate text-sm font-bold text-slate-900">{court.name}</h3>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                              {isSingles ? "Singles · 2 players" : "Doubles · 4 players"}
                            </span>
                          </div>
                          <MiniPickleballCourt
                            courtId={court.id}
                            status="playing"
                            players={players}
                            interactive={false}
                            className="cursor-default"
                          />
                          <p className="mt-3 text-center text-xs font-semibold text-slate-600">
                            {sideA.map((player) => player.name).join(" & ")} <span className="px-1 text-slate-400">vs</span> {sideB.map((player) => player.name).join(" & ")}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-emerald-900/20 bg-white/70 px-5 py-8 text-center text-sm text-slate-600">
                    No active rallies right now. Live mini-courts will appear here when a game starts.
                  </div>
                )}
              </section>
            )}

            {status.event_history && (
              <section className="mt-8" aria-labelledby="event-history-heading">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Read only</p>
                <h2 id="event-history-heading" className="mt-1 text-xl font-extrabold text-slate-950">{status.event_history.event_name ?? "Event"} match history</h2>
                <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-emerald-900/10 bg-white px-4">
                  {status.event_history.games.map((game) => <article key={game.id} className="py-3 text-sm">
                    <p className="font-bold text-slate-900">Game {game.game_number} · {game.court.name} · {game.status}</p>
                    <p className="mt-1 text-slate-700">{game.team_a.players.map((entry) => entry.name).join(" & ")} {game.team_a.points ?? "—"} vs {game.team_b.points ?? "—"} {game.team_b.players.map((entry) => entry.name).join(" & ")}</p>
                    <p className="mt-1 text-xs text-slate-500">{game.started_at ? new Date(game.started_at).toLocaleString() : "Start unavailable"} – {game.ended_at ? new Date(game.ended_at).toLocaleString() : "End unavailable"}</p>
                  </article>)}
                  {status.event_history.games.length === 0 && <p className="py-4 text-sm text-slate-500">No completed or cancelled games yet.</p>}
                </div>
              </section>
            )}

            {error && (
              <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Couldn’t refresh just now. Showing your last saved status. {error}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-500">Updates automatically every 15 seconds{lastUpdated ? ` · Last checked ${lastUpdated}` : ""}</p>
              <Link href="/player" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                Register another player <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
