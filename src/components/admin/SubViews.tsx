"use client";

import React, { useMemo, useState } from "react";
import type {
  AnalyticsData,
  Game,
  Player,
  SkillLevel,
} from "@/types/pickleball";
import { Button, SkillBadge } from "@/components/ui/Primitives";
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  QrCode,
  Search,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/* 1. Player Rankings Leaderboard View                                        */
/* -------------------------------------------------------------------------- */
export function RankingsView({
  players,
  busy,
  onShowQr,
  onQuickQueue,
}: {
  players: Player[];
  busy: boolean;
  onShowQr: (player: Player) => void;
  onQuickQueue: (player: Player) => void;
}) {
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState<"all" | SkillLevel>("all");

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const matchName = p.name.toLowerCase().includes(search.toLowerCase());
      const matchSkill =
        skillFilter === "all" || p.skill_level === skillFilter;
      return matchName && matchSkill;
    });
  }, [players, search, skillFilter]);

  return (
    <div className="space-y-6">
      {/* Podium Top 3 */}
      {players.length >= 3 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {players.slice(0, 3).map((p, idx) => {
            const total = p.wins + p.losses + p.draws || 1;
            const winPct = Math.round((p.wins / total) * 100);
            return (
              <div
                key={p.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                  idx === 0
                    ? "border-amber-300 ring-1 ring-amber-400/20"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${
                      idx === 0
                        ? "bg-amber-100 text-amber-800"
                        : idx === 1
                          ? "bg-slate-200 text-slate-800"
                          : "bg-orange-100 text-orange-800"
                    }`}
                  >
                    #{p.rank ?? idx + 1}
                  </span>
                  <SkillBadge skill={p.skill_level} />
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  {p.name}
                </h3>
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-800">
                    {p.wins}W – {p.losses}L – {p.draws}D
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-emerald-600">
                    {winPct}% Win Rate
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-500">
                  Average gap <span className="font-mono text-emerald-800">{p.average_point_gap?.toFixed(2) ?? "—"}</span> · Allowed <span className="font-mono text-slate-700">{p.average_points_allowed?.toFixed(2) ?? "—"}</span> · {p.games_played ?? total} games
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Search + Skill Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search club members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(["all", "pro", "advanced", "intermediate", "beginner"] as const).map(
              (tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSkillFilter(tier)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    skillFilter === tier
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tier}
                </button>
              ),
            )}
          </div>
        </div>

        <p className="mb-3 text-xs text-slate-500">Ranked by win rate, then average point gap per game, then average points allowed per game. Complete ties share a rank.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">Rank</th>
                <th className="py-3 pr-4">Player</th>
                <th className="py-3 pr-4">Tier</th>
                <th className="py-3 pr-4">Record</th>
                <th className="py-3 pr-4">Avg Gap / Game</th>
                <th className="py-3 pr-4">Avg Allowed</th>
                <th className="py-3 pr-4">Games</th>
                <th className="py-3 pr-4">Win %</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p, idx) => {
                const total = p.wins + p.losses + p.draws;
                const pct = total > 0 ? Math.round((p.wins / total) * 100) : 0;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-slate-500">
                      #{p.rank ?? idx + 1}
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {p.name}
                    </td>
                    <td className="py-3 pr-4">
                      <SkillBadge skill={p.skill_level} />
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-700">
                      {p.wins}W - {p.losses}L - {p.draws}D
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-emerald-800">
                      {p.average_point_gap === undefined ? "—" : `${p.average_point_gap > 0 ? "+" : ""}${p.average_point_gap.toFixed(2)}`}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{p.average_points_allowed?.toFixed(2) ?? "—"}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{p.games_played ?? total}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-sky-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {p.active_status ? (
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 capitalize">
                          {p.active_status}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Clubhouse</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => onShowQr(p)}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Pass
                        </Button>
                        {!p.active_status && (
                          <Button
                            size="xs"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => onQuickQueue(p)}
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            Queue
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Completed Match History View                                            */
/* -------------------------------------------------------------------------- */
function formatHistoryTime(value?: string | null): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
}

function formatElapsedMatchDuration(startedAt?: string, finishedAt?: string | null): string | null {
  if (!startedAt || !finishedAt) return null;

  const elapsedMilliseconds = Date.parse(finishedAt) - Date.parse(startedAt);
  if (!Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds < 0) return null;

  const elapsedSeconds = Math.round(elapsedMilliseconds / 1000);
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;

  if (minutes === 0) return `${seconds} sec`;
  if (seconds === 0) return `${minutes} min`;

  return `${minutes} min ${seconds} sec`;
}

export function HistoryView({ games }: { games: Game[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Daily Play History
          </h2>
          <p className="text-xs text-slate-500">
            Regular daily-play matches only. Event match history stays with its event, even after it ends.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-700">
          {games.length} Recorded Matches
        </span>
      </div>

      {games.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">
          No completed games recorded yet.
        </p>
      ) : (
        <div className="space-y-3">
          {games.map((g) => {
            const sideA = g.players.filter((p) => p.side === 0);
            const sideB = g.players.filter((p) => p.side === 1);
            const aWon = g.team_a_score > g.team_b_score;
            const bWon = g.team_b_score > g.team_a_score;
            const startedAt = formatHistoryTime(g.started_at);
            const finishedAt = formatHistoryTime(g.finished_at);
            const elapsedDuration = formatElapsedMatchDuration(g.started_at, g.finished_at);

            return (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:bg-slate-50/50"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-bold text-slate-800">
                      {g.court_name}
                    </span>
                    {(startedAt || finishedAt) && <span aria-hidden="true">·</span>}
                    <span>{startedAt && finishedAt ? `${startedAt}–${finishedAt}` : finishedAt ?? "Completed"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {elapsedDuration ?? "Duration unavailable"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span
                      className={`font-semibold ${
                        aWon ? "text-emerald-700 font-bold" : "text-slate-700"
                      }`}
                    >
                      {aWon && (
                        <Trophy className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                      )}
                      {sideA.map((p) => p.player.name).join(" & ")}
                    </span>
                    <span className="font-mono text-xs text-slate-400">vs</span>
                    <span
                      className={`font-semibold ${
                        bWon ? "text-emerald-700 font-bold" : "text-slate-700"
                      }`}
                    >
                      {bWon && (
                        <Trophy className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                      )}
                      {sideB.map((p) => p.player.name).join(" & ")}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900 px-4 py-2 font-mono text-base font-extrabold text-white tabular-nums">
                  {g.team_a_score} – {g.team_b_score}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Club Operations Analytics View                                          */
/* -------------------------------------------------------------------------- */
function formatPointDiff(value?: number): string {
  if (value === undefined) return "—";
  return value > 0 ? `+${value}` : String(value);
}

function formatMatchDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null) return "No data";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function AnalyticsView({ analytics }: { analytics: AnalyticsData | null }) {
  if (!analytics) return null;

  const tiers: { key: SkillLevel; label: string; color: string }[] = [
    { key: "pro", label: "Pro (4.5+)", color: "bg-violet-500" },
    { key: "advanced", label: "Advanced (4.0)", color: "bg-sky-500" },
    { key: "intermediate", label: "Intermediate (3.5)", color: "bg-emerald-500" },
    { key: "beginner", label: "Beginner (2.5–3.0)", color: "bg-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Court Utilization
            </span>
            <Activity className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {analytics.court_utilization_pct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.active_games} active matches in play
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Avg Queue Wait
            </span>
            <Clock className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {analytics.avg_wait_minutes}m
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.waiting_count} players currently waiting
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Matches Completed
            </span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {analytics.completed_games}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.recent_points_scored} total rally points logged
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Registered Roster
            </span>
            <Users className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {analytics.total_players}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Active club members with QR passes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Average Match", value: formatMatchDuration(analytics.time?.avg_seconds), detail: `Across ${analytics.time?.counted_games ?? 0} timed matches` },
          { label: "Fastest Match", value: formatMatchDuration(analytics.time?.fastest_seconds), detail: "Shortest valid completed match" },
          { label: "Longest Match", value: formatMatchDuration(analytics.time?.longest_seconds), detail: "Longest valid completed match" },
          { label: "Match Formats", value: `${analytics.singles_games ?? 0} / ${analytics.doubles_games ?? 0}`, detail: "Singles / doubles completed" },
        ].map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{metric.label}</p>
            <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">{metric.value}</p>
            <p className="mt-1 text-xs text-slate-500">{metric.detail}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs">
        <div className="mb-5 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-emerald-700" />
          <div>
            <h3 className="text-base font-bold text-slate-900">Match Score Breakdown</h3>
            <p className="text-xs text-slate-500">Score margins across completed matches</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { label: "Close · 1–2 point gap", value: analytics.scores?.close ?? 0, color: "bg-amber-500" },
            { label: "Competitive · 3–5 gap", value: analytics.scores?.moderate ?? 0, color: "bg-sky-500" },
            { label: "Decisive · 6+ gap", value: analytics.scores?.lopsided ?? 0, color: "bg-emerald-600" },
          ].map((item) => {
            const total = analytics.completed_games || 0;
            const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div key={item.label}>
                <div className="mb-2 flex justify-between gap-3 text-xs font-semibold">
                  <span className="text-slate-600">{item.label}</span>
                  <span className="font-mono text-slate-900">{item.value} ({percent}%)</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
          Average final score: <span className="font-mono font-bold text-slate-900">{analytics.scores?.avg_winning ?? "—"} – {analytics.scores?.avg_losing ?? "—"}</span>
        </p>
        <p className="mt-2 text-xs text-slate-400">Match times exclude games shorter than 1 minute or longer than 3 hours.</p>
      </div>

      {/* Skill Tier Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-sky-600" />
          <h3 className="text-base font-bold text-slate-900">
            Club Skill Rating Distribution
          </h3>
        </div>

        <div className="space-y-4">
          {tiers.map((t) => {
            const count = analytics.skill_breakdown[t.key] ?? 0;
            const pct =
              analytics.total_players > 0
                ? Math.round((count / analytics.total_players) * 100)
                : 0;
            return (
              <div key={t.key} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">{t.label}</span>
                  <span className="font-mono text-slate-900">
                    {count} players ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${t.color}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
