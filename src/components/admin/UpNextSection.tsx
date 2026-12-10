"use client";

import React from "react";
import type { Matchup, QueueEntry } from "@/types/pickleball";
import { Button, SkillBadge } from "@/components/ui/Primitives";
import {
  Play,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/* Pending Walk-In Approvals Panel (with Smart Duplicate Player Linker)       */
/* -------------------------------------------------------------------------- */
export function PendingApprovalsSection({
  pending,
  busy,
  onApprove,
  onReject,
  onLink,
}: {
  pending: QueueEntry[];
  busy: boolean;
  onApprove: (entry: QueueEntry) => void;
  onReject: (entryId: number) => void;
  onLink: (entryId: number, playerId: number) => void;
}) {
  if (pending.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-300/90 bg-amber-50/70 p-5 shadow-2xs">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
            {pending.length}
          </span>
          <h3 className="text-sm font-bold text-amber-950">
            Walk-In Kiosk Registrations Awaiting Approval
          </h3>
        </div>
        <span className="text-xs font-medium text-amber-800/80">
          Duplicate check active
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {pending.map((entry) => (
          <div
            key={entry.id}
            className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-400">
                  #{entry.queue_number}
                </span>
                <span className="font-bold text-slate-900">
                  {entry.player?.name}
                </span>
                {entry.player && (
                  <SkillBadge skill={entry.player.skill_level} />
                )}
                {entry.player?.phone && (
                  <span className="text-xs text-slate-400">
                    {entry.player.phone}
                  </span>
                )}
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {entry.match_type === "any" ? "Either" : entry.match_type}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="success"
                  disabled={busy}
                  onClick={() => onApprove(entry)}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Approve
                </Button>
                <Button
                  size="xs"
                  variant="danger"
                  disabled={busy}
                  onClick={() => onReject(entry.id)}
                >
                  Reject
                </Button>
              </div>
            </div>

            {entry.possible_matches && entry.possible_matches.length > 0 && (
              <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/75 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-900">
                  Returning Club Member Detected:
                </p>
                <div className="mt-1.5 space-y-1.5">
                  {entry.possible_matches.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-950"
                    >
                      <span>
                        <strong className="font-semibold">{m.name}</strong>
                        {m.phone && (
                          <span className="ml-1 text-sky-700">({m.phone})</span>
                        )}{" "}
                        · {m.wins}W-{m.losses}L-{m.draws}D
                        {m.active_status && (
                          <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            already {m.active_status}
                          </span>
                        )}
                      </span>
                      <Button
                        size="xs"
                        variant="secondary"
                        disabled={busy || !!m.active_status}
                        onClick={() => onLink(entry.id, m.id)}
                      >
                        Same person
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Up Next Staged Matchups Section                                            */
/* -------------------------------------------------------------------------- */
export function UpNextSection({
  matchups,
  loading,
  busy,
  canStart,
  queueCount,
  eventAutoQueue,
  onFormMatchup,
  onSmartForm,
  onStart,
  onCancel,
}: {
  matchups: Matchup[];
  loading: boolean;
  busy: boolean;
  canStart: boolean;
  queueCount: number;
  eventAutoQueue: boolean;
  onFormMatchup: () => void;
  onSmartForm: (matchSize: 2 | 4) => void;
  onStart: (matchup: Matchup) => void;
  onCancel: (matchup: Matchup) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Up Next · Staged On-Deck Matchups
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {matchups.length}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {eventAutoQueue
              ? "Event players are paired automatically, even while courts are busy. Start the next matchup when a court opens."
              : "Pre-stage skill-balanced 2v2 doubles or 1v1 singles games ready for the next open court."}
          </p>
        </div>

        {!eventAutoQueue && <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={busy || queueCount < 4}
            onClick={() => onSmartForm(4)}
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
            Smart 2v2 Balance
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy || queueCount < 2}
            onClick={() => onSmartForm(2)}
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Smart 1v1 Balance
          </Button>
          <Button
            size="sm"
            variant="dark"
            disabled={busy || queueCount < 2}
            onClick={onFormMatchup}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Manual Builder
          </Button>
        </div>}
      </div>

      {loading && matchups.length === 0 ? (
        <div className="mt-4 h-20 animate-pulse rounded-xl bg-slate-50" />
      ) : matchups.length === 0 ? (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-4 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400" />
            {eventAutoQueue
              ? "No 2v2 matchup is waiting yet. Event players will be paired here automatically when four are ready."
              : "No matchups currently staged on deck. Use Smart Balance or Manual Builder to line up the next game."}
          </span>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {matchups.map((m, idx) => {
            const sideA = m.players.filter((p) => p.side === 0);
            const sideB = m.players.filter((p) => p.side === 1);
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-slate-300"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    DECK #{idx + 1}
                  </span>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900">
                      <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-sky-500" />
                      {sideA.map((p) => p.player.name).join(" & ")}
                    </div>
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      VS
                    </span>
                    <div className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900">
                      <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-amber-500" />
                      {sideB.map((p) => p.player.name).join(" & ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="success"
                    disabled={busy || !canStart}
                    onClick={() => onStart(m)}
                    title={
                      canStart
                      ? "Start on an available event court"
                        : "Wait for an open court"
                    }
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start Now
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => onCancel(m)}
                    title="Return players to queue"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
