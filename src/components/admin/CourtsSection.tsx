"use client";

import React, { useState } from "react";
import type { Court, Game, Matchup } from "@/types/pickleball";
import { MiniPickleballCourt } from "@/components/court/MiniPickleballCourt";
import { Button } from "@/components/ui/Primitives";
import {
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  Trophy,
  Wrench,
  Zap,
} from "lucide-react";

interface CourtsSectionProps {
  courts: Court[];
  loading: boolean;
  busy: boolean;
  canAssign: boolean;
  nextMatchup?: Matchup | null;
  onAssign: (courtId: number) => void;
  onQuickStartMatchup: (matchup: Matchup, courtId: number) => void;
  onSetStatus: (court: Court, status: "available" | "maintenance") => void;
  onLiveScoreChange: (game: Game, nextA: number, nextB: number) => void;
  onFinishGame: (game: Game) => void;
  onAddCourt: (name: string) => Promise<unknown>;
}

export function CourtsSection({
  courts,
  loading,
  busy,
  canAssign,
  nextMatchup,
  onAssign,
  onQuickStartMatchup,
  onSetStatus,
  onLiveScoreChange,
  onFinishGame,
  onAddCourt,
}: CourtsSectionProps) {
  const [filter, setFilter] = useState<"all" | "playing" | "available" | "maintenance">("all");
  const [addingOpen, setAddingOpen] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");

  const counts = {
    all: courts.length,
    playing: courts.filter((c) => c.status === "playing").length,
    available: courts.filter((c) => c.status === "available").length,
    maintenance: courts.filter((c) => c.status === "maintenance").length,
  };

  const visibleCourts =
    filter === "all" ? courts : courts.filter((c) => c.status === filter);

  const handleCreateCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourtName.trim()) return;
    await onAddCourt(newCourtName.trim());
    setNewCourtName("");
    setAddingOpen(false);
  };

  return (
    <section className="space-y-4">
      {/* Section Header + Filter Pills + Add Court */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Live Court Telemetry &amp; Rally View
          </h2>
          <p className="text-xs text-slate-500">
            Real-time player dot positions, rally tempo simulation, and instant court controls
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            {(
              [
                ["all", `All (${counts.all})`],
                ["playing", `Live (${counts.playing})`],
                ["available", `Open (${counts.available})`],
                ["maintenance", `Maint (${counts.maintenance})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  filter === key
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!addingOpen ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAddingOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Court
            </Button>
          ) : (
            <form
              onSubmit={handleCreateCourt}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
            >
              <input
                type="text"
                placeholder="e.g. Court 7 · Patio"
                value={newCourtName}
                onChange={(e) => setNewCourtName(e.target.value)}
                autoFocus
                className="w-40 px-2.5 py-1 text-xs font-medium text-slate-900 focus:outline-none"
              />
              <Button type="submit" size="xs" variant="primary" disabled={busy}>
                Save
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setAddingOpen(false)}
              >
                Cancel
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Courts Responsive Grid */}
      {loading && courts.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visibleCourts.map((court) => {
            const game = court.active_game;
            const sideA = game?.players.filter((p) => p.side === 0) ?? [];
            const sideB = game?.players.filter((p) => p.side === 1) ?? [];

            return (
              <div
                key={court.id}
                className={`group flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition-all duration-200 hover:shadow-md ${
                  court.status === "playing"
                    ? "border-slate-200/90 ring-1 ring-sky-500/10"
                    : court.status === "available"
                      ? "border-emerald-200/90"
                      : "border-slate-200 bg-slate-50/40"
                }`}
              >
                <div className="space-y-3">
                  {/* Card Top Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          court.status === "playing"
                            ? "bg-sky-500 animate-pulse"
                            : court.status === "available"
                              ? "bg-emerald-500"
                              : "bg-amber-500"
                        }`}
                      />
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {court.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {court.status === "playing" && game ? (
                        <>
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-100">
                            {game.players.length === 2 ? "SINGLES · 2 PLAYERS" : "DOUBLES · 4 PLAYERS"}
                          </span>
                          <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-inset ring-sky-100">
                            FIRST TO {game.target_score ?? 11}{game.win_by_2 ? " · WIN BY 2" : ""}
                          </span>
                        </>
                      ) : court.status === "available" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          OPEN · READY
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
                          MAINTENANCE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Interactive Animated Mini Pickleball Court */}
                  <MiniPickleballCourt
                    courtId={court.id}
                    status={court.status}
                    rallyMode="balanced"
                    players={game?.players ?? []}
                    onCourtClick={
                      court.status === "available"
                        ? () => onAssign(court.id)
                        : undefined
                    }
                  />
                </div>

                {/* Card Bottom Interactive Controls */}
                <div className="mt-3.5 pt-3 border-t border-slate-100">
                  {court.status === "playing" && game ? (
                    <div className="space-y-3">
                      {/* Live Score Strip */}
                      <div className="grid grid-cols-11 items-center gap-1 rounded-xl bg-slate-50 px-3 py-2">
                        <div className="col-span-4 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                            <span className="truncate text-xs font-bold text-slate-800">
                              {sideA.map((p) => p.player.name.split(" ")[0]).join(" / ")}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onLiveScoreChange(
                                  game,
                                  Math.max(0, game.team_a_score - 1),
                                  game.team_b_score,
                                )
                              }
                              className="h-5 w-5 rounded bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-mono text-sm font-extrabold text-sky-700 tabular-nums">
                              {game.team_a_score}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onLiveScoreChange(
                                  game,
                                  game.team_a_score + 1,
                                  game.team_b_score,
                                )
                              }
                              className="h-5 w-5 rounded bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="col-span-3 text-center">
                          <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                            VS
                          </span>
                        </div>

                        <div className="col-span-4 min-w-0 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="truncate text-xs font-bold text-slate-800">
                              {sideB.map((p) => p.player.name.split(" ")[0]).join(" / ")}
                            </span>
                            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                          </div>
                          <div className="mt-1 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onLiveScoreChange(
                                  game,
                                  game.team_a_score,
                                  Math.max(0, game.team_b_score - 1),
                                )
                              }
                              className="h-5 w-5 rounded bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-mono text-sm font-extrabold text-amber-700 tabular-nums">
                              {game.team_b_score}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onLiveScoreChange(
                                  game,
                                  game.team_a_score,
                                  game.team_b_score + 1,
                                )
                              }
                              className="h-5 w-5 rounded bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="xs"
                          variant="dark"
                          disabled={busy}
                          onClick={() => onFinishGame(game)}
                        >
                          <Trophy className="h-3.5 w-3.5 text-amber-400" />
                          Finish Match
                        </Button>
                      </div>
                    </div>
                  ) : court.status === "available" ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="xs"
                          variant="primary"
                          disabled={busy || !canAssign}
                          onClick={() => onAssign(court.id)}
                        >
                          <Play className="h-3.5 w-3.5" />
                          Assign Queue
                        </Button>

                        {nextMatchup && (
                          <Button
                            size="xs"
                            variant="success"
                            disabled={busy}
                            onClick={() =>
                              onQuickStartMatchup(nextMatchup, court.id)
                            }
                          >
                            <Zap className="h-3.5 w-3.5" />
                            Start Up-Next
                          </Button>
                        )}
                      </div>

                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => onSetStatus(court, "maintenance")}
                        title="Put court on maintenance"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        Maint
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">
                        Paused for court care
                      </span>
                      <Button
                        size="xs"
                        variant="success"
                        disabled={busy}
                        onClick={() => onSetStatus(court, "available")}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen Court
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
