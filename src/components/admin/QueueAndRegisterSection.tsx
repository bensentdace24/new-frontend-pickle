"use client";

import React, { useEffect, useState } from "react";
import type {
  Game,
  JoinQueuePayload,
  MatchType,
  Player,
  QueueEntry,
  SkillLevel,
} from "@/types/pickleball";
import {
  Button,
  SkillBadge,
} from "@/components/ui/Primitives";
import {
  Clock,
  Play,
  QrCode,
  Trophy,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/* Register & Add to Queue Form                                               */
/* -------------------------------------------------------------------------- */
export function AddToQueueForm({
  busy,
  players,
  onJoin,
}: {
  busy: boolean;
  players: Player[];
  onJoin: (data: JoinQueuePayload) => Promise<void>;
}) {
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("intermediate");
  const [matchType, setMatchType] = useState<MatchType>("doubles");
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const inactiveMembers = players.filter((p) => !p.active_status);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "existing") {
        if (!selectedPlayerId) return;
        await onJoin({
          player_id: Number(selectedPlayerId),
          match_type: matchType,
        });
        setSelectedPlayerId("");
      } else {
        if (!name.trim()) return;
        await onJoin({
          name: name.trim(),
          phone: phone.trim() || undefined,
          skill_level: skillLevel,
          match_type: matchType,
        });
        setName("");
        setPhone("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Register &amp; Check Player Into Queue
          </h3>
          <p className="text-xs text-slate-500">
            Add a walk-in guest with instant QR pass or check in a returning member
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition ${
              mode === "new"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            New Walk-In
          </button>
          <button
            type="button"
            onClick={() => setMode("existing")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition ${
              mode === "existing"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Returning Member ({inactiveMembers.length})
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 sm:grid-cols-12"
      >
        {mode === "new" ? (
          <>
            <div className="sm:col-span-4">
              <input
                type="text"
                required
                placeholder="Player full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                placeholder="Phone (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-medium text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </>
        ) : (
          <div className="sm:col-span-9">
            <select
              required
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            >
              <option value="">Select returning club player...</option>
              {inactiveMembers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.skill_level?.toUpperCase() ?? "UNRATED"} ({p.wins}W-{p.losses}L)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:col-span-3 flex gap-2">
          <select
            value={matchType}
            onChange={(e) => setMatchType(e.target.value as MatchType)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-sky-500 focus:bg-white focus:outline-none"
          >
            <option value="doubles">Doubles</option>
            <option value="singles">Singles</option>
            <option value="any">Either</option>
          </select>

          <Button
            type="submit"
            variant="primary"
            disabled={busy || submitting}
            className="shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            Join
          </Button>
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Waiting Queue List & Active Games Feed                                     */
/* -------------------------------------------------------------------------- */
export function QueueAndGamesGrid({
  entries,
  games,
  loadingQueue,
  loadingGames,
  busy,
  canAssign,
  eventQueueCount,
  onAssign,
  onClearEventQueue,
  onCancelEntry,
  onShowQr,
  onFinishGame,
}: {
  entries: QueueEntry[];
  games: Game[];
  loadingQueue: boolean;
  loadingGames: boolean;
  busy: boolean;
  canAssign: boolean;
  eventQueueCount: number;
  onAssign: () => void;
  onClearEventQueue: () => void;
  onCancelEntry: (entry: QueueEntry) => void;
  onShowQr: (player: Player) => void;
  onFinishGame: (game: Game) => void;
}) {
  const [referenceTime, setReferenceTime] = useState<number | null>(null);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => setReferenceTime(Date.now()), 0);
    const refreshTimer = window.setInterval(() => setReferenceTime(Date.now()), 60_000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(refreshTimer);
    };
  }, []);

  const getWaitMinutes = (iso: string) => referenceTime === null
    ? null
    : Math.max(1, Math.round((referenceTime - new Date(iso).getTime()) / 60_000));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Waiting Queue Column */}
      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">Waiting Queue</h3>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-bold text-sky-700 ring-1 ring-inset ring-sky-200">
              {entries.length} waiting
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {eventQueueCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={onClearEventQueue}
                title="Remove all waiting and on-deck players from this event"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                Clear event queue · {eventQueueCount}
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              disabled={busy || !canAssign}
              onClick={onAssign}
            >
              <Play className="h-3.5 w-3.5" />
              Assign Court
            </Button>
          </div>
        </div>

        {loadingQueue && entries.length === 0 ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-50" />
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
            Queue is clear — register players above to start matching.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {entries.map((entry, idx) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-mono text-xs font-bold text-slate-700">
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {entry.player?.name}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        #{entry.queue_number}
                      </span>
                      {entry.player && (
                        <SkillBadge skill={entry.player.skill_level} />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2.5 text-xs text-slate-500">
                      <span className="capitalize">
                        {entry.match_type === "any"
                          ? "Either format"
                          : entry.match_type}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {getWaitMinutes(entry.joined_at) ?? "—"}m wait
                      </span>
                      {entry.player && (
                        <>
                          <span>·</span>
                          <span>
                            {entry.player.wins}W-{entry.player.losses}L
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {entry.player && (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => onShowQr(entry.player!)}
                      title="Show player QR pass"
                    >
                      <QrCode className="h-4 w-4 text-slate-500" />
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => onCancelEntry(entry)}
                    title={entry.event_id ? "Check player out of this event queue" : "Remove from queue"}
                  >
                    <X className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Active Matches Summary Column */}
      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Active Matches Roster
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              {games.length} playing
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Synced with live courts above
          </span>
        </div>

        {loadingGames && games.length === 0 ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-50" />
        ) : games.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
            No active games in progress right now.
          </div>
        ) : (
          <div className="space-y-3">
            {games.map((game) => {
              const sideA = game.players.filter((p) => p.side === 0);
              const sideB = game.players.filter((p) => p.side === 1);
              return (
                <div
                  key={game.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-slate-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {game.court_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-extrabold text-slate-900 ring-1 ring-slate-200 tabular-nums">
                        {game.team_a_score} – {game.team_b_score}
                      </span>
                      <Button
                        size="xs"
                        variant="dark"
                        disabled={busy}
                        onClick={() => onFinishGame(game)}
                      >
                        <Trophy className="h-3.5 w-3.5 text-amber-400" />
                        Finish
                      </Button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-sky-200/80 bg-white px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                        Team A
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                        {sideA.map((p) => p.player.name).join(" & ")}
                      </p>
                    </div>
                    <div className="rounded-lg border border-amber-200/80 bg-white px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                        Team B
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                        {sideB.map((p) => p.player.name).join(" & ")}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
