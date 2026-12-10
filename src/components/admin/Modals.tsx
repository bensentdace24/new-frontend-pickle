"use client";

import React, { useMemo, useState } from "react";
import type {
  Court,
  Game,
  GamePlayer,
  QueueEntry,
} from "@/types/pickleball";
import { Button, SkillBadge } from "@/components/ui/Primitives";
import { MiniPickleballCourt } from "@/components/court/MiniPickleballCourt";
import {
  Check,
  Copy,
  QrCode,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/* 1. Interactive Court Assignment Modal (with Live Court Preview!)           */
/* -------------------------------------------------------------------------- */
export function AssignModal({
  courts,
  entries,
  initialCourtId,
  busy,
  error,
  onSubmit,
  onClose,
}: {
  courts: Court[];
  entries: QueueEntry[];
  initialCourtId: number | null;
  busy: boolean;
  error: string | null;
  onSubmit: (
    courtId: number,
    assignments: { queue_id: number; side: 0 | 1 }[],
  ) => void;
  onClose: () => void;
}) {
  const [selectedCourtId, setSelectedCourtId] = useState<number>(
    initialCourtId ?? courts[0]?.id ?? 0,
  );

  // Pre-populate balanced default from top waiting entries
  const [teamAIds, setTeamAIds] = useState<number[]>(() =>
    entries.length >= 4
      ? [entries[0].id, entries[1].id]
      : entries[0]
        ? [entries[0].id]
        : [],
  );
  const [teamBIds, setTeamBIds] = useState<number[]>(() =>
    entries.length >= 4
      ? [entries[2].id, entries[3].id]
      : entries[1]
        ? [entries[1].id]
        : [],
  );

  const assignSide = (queueId: number, side: 0 | 1 | null) => {
    setTeamAIds((prev) => prev.filter((id) => id !== queueId));
    setTeamBIds((prev) => prev.filter((id) => id !== queueId));
    if (side === 0) {
      setTeamAIds((prev) => (prev.length < 2 ? [...prev, queueId] : [prev[1], queueId]));
    } else if (side === 1) {
      setTeamBIds((prev) => (prev.length < 2 ? [...prev, queueId] : [prev[1], queueId]));
    }
  };

  const previewPlayers = useMemo<GamePlayer[]>(() => {
    const list: GamePlayer[] = [];
    teamAIds.forEach((qid) => {
      const e = entries.find((item) => item.id === qid);
      if (e?.player) {
        list.push({
          id: qid,
          player_id: e.player.id,
          side: 0,
          player: e.player,
        });
      }
    });
    teamBIds.forEach((qid) => {
      const e = entries.find((item) => item.id === qid);
      if (e?.player) {
        list.push({
          id: qid,
          player_id: e.player.id,
          side: 1,
          player: e.player,
        });
      }
    });
    return list;
  }, [entries, teamAIds, teamBIds]);

  const valid =
    selectedCourtId > 0 && teamAIds.length >= 1 && teamBIds.length >= 1;

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const assignments: { queue_id: number; side: 0 | 1 }[] = [
      ...teamAIds.map((queue_id) => ({ queue_id, side: 0 as const })),
      ...teamBIds.map((queue_id) => ({ queue_id, side: 1 as const })),
    ];
    onSubmit(selectedCourtId, assignments);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Assign Players &amp; Start Court Rally
            </h2>
            <p className="text-xs text-slate-500">
              Place players onto Team A (Sky) and Team B (Amber) to launch live play
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleLaunch} className="space-y-5 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {/* Top Settings + Live Court Preview */}
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            <div className="space-y-4 md:col-span-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Target Open Court
                </label>
                <select
                  value={selectedCourtId}
                  onChange={(e) => setSelectedCourtId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none"
                >
                  {courts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Available)
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="md:col-span-6">
              <MiniPickleballCourt
                courtId={999}
                status={previewPlayers.length >= 2 ? "playing" : "available"}
                players={previewPlayers}
                interactive={false}
              />
            </div>
          </div>

          {/* Queue Selection List */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Select Players from Queue ({teamAIds.length} vs {teamBIds.length})
              </span>
              <span className="text-xs text-slate-400">
                Max 2 per side (Singles 1v1 or Doubles 2v2)
              </span>
            </div>

            <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
              {entries.map((entry) => {
                const inA = teamAIds.includes(entry.id);
                const inB = teamBIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm transition ${
                      inA
                        ? "bg-sky-50/70"
                        : inB
                          ? "bg-amber-50/70"
                          : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        #{entry.queue_number}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {entry.player?.name}
                      </span>
                      {entry.player && (
                        <SkillBadge skill={entry.player.skill_level} />
                      )}
                      <span className="text-xs text-slate-400">
                        {entry.match_type === "any" ? "Either" : entry.match_type}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => assignSide(entry.id, inA ? null : 0)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition ${
                          inA
                            ? "bg-sky-600 text-white shadow-2xs"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700"
                        }`}
                      >
                        Team A
                      </button>
                      <button
                        type="button"
                        onClick={() => assignSide(entry.id, inB ? null : 1)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition ${
                          inB
                            ? "bg-amber-500 text-white shadow-2xs"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700"
                        }`}
                      >
                        Team B
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!valid || busy}>
              {busy ? "Starting Match..." : "Start Live Court Match"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Form Up-Next Matchup Modal                                              */
/* -------------------------------------------------------------------------- */
export function FormMatchupModal({
  entries,
  busy,
  error,
  onSubmit,
  onClose,
}: {
  entries: QueueEntry[];
  busy: boolean;
  error: string | null;
  onSubmit: (
    assignments: { queue_id: number; side: 0 | 1 }[],
  ) => void;
  onClose: () => void;
}) {
  const [teamAIds, setTeamAIds] = useState<number[]>(() =>
    entries.length >= 4
      ? [entries[0].id, entries[3].id]
      : entries[0]
        ? [entries[0].id]
        : [],
  );
  const [teamBIds, setTeamBIds] = useState<number[]>(() =>
    entries.length >= 4
      ? [entries[1].id, entries[2].id]
      : entries[1]
        ? [entries[1].id]
        : [],
  );

  const toggleSide = (queueId: number, side: 0 | 1 | null) => {
    setTeamAIds((prev) => prev.filter((id) => id !== queueId));
    setTeamBIds((prev) => prev.filter((id) => id !== queueId));
    if (side === 0) {
      setTeamAIds((prev) => (prev.length < 2 ? [...prev, queueId] : [prev[1], queueId]));
    } else if (side === 1) {
      setTeamBIds((prev) => (prev.length < 2 ? [...prev, queueId] : [prev[1], queueId]));
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (teamAIds.length === 0 || teamBIds.length === 0) return;
    onSubmit([
      ...teamAIds.map((queue_id) => ({ queue_id, side: 0 as const })),
      ...teamBIds.map((queue_id) => ({ queue_id, side: 1 as const })),
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Stage &ldquo;Up Next&rdquo; Matchup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-5 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {entries.map((entry) => {
              const inA = teamAIds.includes(entry.id);
              const inB = teamBIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">
                      #{entry.queue_number}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {entry.player?.name}
                    </span>
                    {entry.player && (
                      <SkillBadge skill={entry.player.skill_level} />
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSide(entry.id, inA ? null : 0)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        inA
                          ? "bg-sky-600 text-white"
                          : "border border-slate-200 text-slate-600"
                      }`}
                    >
                      Team A
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSide(entry.id, inB ? null : 1)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        inB
                          ? "bg-amber-500 text-white"
                          : "border border-slate-200 text-slate-600"
                      }`}
                    >
                      Team B
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || teamAIds.length === 0 || teamBIds.length === 0}
            >
              <Sparkles className="h-4 w-4" />
              Stage Matchup On Deck
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Finish Game & Score Recorder Modal                                      */
/* -------------------------------------------------------------------------- */
export function FinishGameModal({
  game,
  busy,
  error,
  onSubmit,
  onClose,
}: {
  game: Game;
  busy: boolean;
  error: string | null;
  onSubmit: (
    teamAScore: number,
    teamBScore: number,
    requeuePlayerIds: number[],
  ) => void;
  onClose: () => void;
}) {
  const [scoreA, setScoreA] = useState<number>(
    game.team_a_score > 0 ? game.team_a_score : game.target_score ?? 11,
  );
  const [scoreB, setScoreB] = useState<number>(
    game.team_b_score > 0 ? game.team_b_score : Math.max(0, (game.target_score ?? 11) - 4),
  );
  const [requeueIds, setRequeueIds] = useState<number[]>(() =>
    game.players.map((gp) => gp.player_id),
  );

  const sideA = game.players.filter((p) => p.side === 0);
  const sideB = game.players.filter((p) => p.side === 1);
  const targetScore = game.target_score ?? 11;
  const scoreWinner = Math.max(scoreA, scoreB);
  const scoreLoser = Math.min(scoreA, scoreB);
  const isFinalScore = scoreWinner >= targetScore && (
    game.win_by_2
      ? scoreWinner - scoreLoser >= 2
      : scoreWinner === targetScore && scoreLoser < targetScore
  );
  const quickPresets = [
    [targetScore, targetScore - 4],
    [targetScore, targetScore - 2],
    [targetScore + 1, targetScore - 1],
    [targetScore - 4, targetScore],
    [targetScore - 2, targetScore],
  ].filter(([a, b]) => a >= 0 && b >= 0 && Math.max(a, b) >= targetScore && (
    game.win_by_2
      ? Math.abs(a - b) >= 2
      : Math.max(a, b) === targetScore && Math.min(a, b) < targetScore
  ));

  const toggleRequeue = (pid: number) => {
    setRequeueIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid],
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Finish Match · {game.court_name}
              </h2>
              <p className="text-xs text-slate-500">
                First to {game.target_score ?? 11}{game.win_by_2 ? " with a two-point lead" : ""}. Record the official score and rotate players back to the queue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(scoreA, scoreB, requeueIds);
          }}
          className="space-y-5 p-6"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          {/* Scoreboard Inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div
              className={`rounded-2xl border-2 p-4 text-center transition ${
                scoreA > scoreB
                  ? "border-sky-500 bg-sky-50/60"
                  : "border-slate-200 bg-slate-50/50"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Team A {scoreA > scoreB ? "· Winner" : ""}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-600">
                {sideA.map((p) => p.player.name).join(" & ")}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setScoreA((s) => Math.max(0, s - 1))}
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={scoreA}
                  onChange={(e) => setScoreA(Math.max(0, Number(e.target.value)))}
                  className="w-16 rounded-xl border border-slate-300 bg-white py-1.5 text-center font-mono text-2xl font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setScoreA((s) => s + 1)}
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div
              className={`rounded-2xl border-2 p-4 text-center transition ${
                scoreB > scoreA
                  ? "border-amber-500 bg-amber-50/60"
                  : "border-slate-200 bg-slate-50/50"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Team B {scoreB > scoreA ? "· Winner" : ""}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-600">
                {sideB.map((p) => p.player.name).join(" & ")}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setScoreB((s) => Math.max(0, s - 1))}
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={scoreB}
                  onChange={(e) => setScoreB(Math.max(0, Number(e.target.value)))}
                  className="w-16 rounded-xl border border-slate-300 bg-white py-1.5 text-center font-mono text-2xl font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setScoreB((s) => s + 1)}
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Quick Score Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-400">
              Quick presets:
            </span>
            {quickPresets.map(([a, b]) => (
              <button
                key={`${a}-${b}`}
                type="button"
                onClick={() => {
                  setScoreA(a);
                  setScoreB(b);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {a}-{b}
              </button>
            ))}
          </div>
          {!isFinalScore && <p className="text-xs font-medium text-rose-700">Enter a winning score for this event: {game.win_by_2 ? `reach ${targetScore} and lead by 2` : `one team reaches ${targetScore}` }.</p>}

          {/* Re-Queue Checkboxes */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Return Players to Waiting Queue ({requeueIds.length}/
                {game.players.length})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRequeueIds(game.players.map((p) => p.player_id))
                  }
                  className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                >
                  All
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => setRequeueIds([])}
                  className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  None
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {game.players.map((gp) => {
                const checked = requeueIds.includes(gp.player_id);
                return (
                  <label
                    key={gp.player_id}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition ${
                      checked
                        ? "border-emerald-300 bg-white text-slate-900 shadow-2xs"
                        : "border-slate-200 bg-slate-100/60 text-slate-500"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRequeue(gp.player_id)}
                      className="rounded accent-emerald-600"
                    />
                    <span className="truncate font-semibold">
                      {gp.player.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={busy || !isFinalScore}>
              <Check className="h-4 w-4" />
              {busy ? "Saving Result..." : "Complete & Free Court"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Deterministic Player QR Check-In Pass Modal                             */
/* -------------------------------------------------------------------------- */
export function PlayerQrCodeModal({
  playerName,
  qrToken,
  onClose,
}: {
  playerName: string;
  qrToken: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  // Build deterministic 15x15 QR-style matrix from qrToken string
  const cells = useMemo(() => {
    const size = 15;
    let hash = 2166136261;
    for (let i = 0; i < qrToken.length; i++) {
      hash ^= qrToken.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number) => {
      const inTL = r < 5 && c < 5;
      const inTR = r < 5 && c >= size - 5;
      const inBL = r >= size - 5 && c < 5;
      if (!inTL && !inTR && !inBL) return null;
      const lr = r < 5 ? r : r - (size - 5);
      const lc = c < 5 ? c : c - (size - 5);
      if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
      if (lr === 2 && lc === 2) return true;
      return false;
    };

    const grid: boolean[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinder(r, c);
        if (finder !== null) {
          grid.push(finder);
        } else {
          hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
          grid.push((hash >>> 0) % 2 === 0);
        }
      }
    }
    return { size, grid };
  }, [qrToken]);

  const copyToken = () => {
    navigator.clipboard?.writeText(qrToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <QrCode className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">{playerName}</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Express Court Check-In Pass Ready
        </p>

        <div className="mx-auto my-5 inline-block rounded-2xl border-2 border-slate-900 bg-white p-4 shadow-sm">
          <svg
            viewBox={`0 0 ${cells.size} ${cells.size}`}
            className="h-40 w-40"
            shapeRendering="crispEdges"
          >
            <rect width={cells.size} height={cells.size} fill="#FFFFFF" />
            {cells.grid.map((filled, idx) => {
              if (!filled) return null;
              const r = Math.floor(idx / cells.size);
              const c = idx % cells.size;
              return (
                <rect
                  key={idx}
                  x={c}
                  y={r}
                  width={1}
                  height={1}
                  fill="#0F172A"
                />
              );
            })}
          </svg>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3.5 py-2 text-xs">
          <span className="font-mono font-semibold text-slate-700">
            {qrToken}
          </span>
          <button
            type="button"
            onClick={copyToken}
            className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        <div className="mt-5">
          <Button variant="dark" className="w-full" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
