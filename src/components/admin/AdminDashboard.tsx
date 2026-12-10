"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  Court,
  Game,
  JoinQueuePayload,
  Matchup,
  Player,
  QueueEntry,
  PickleballEvent,
} from "@/types/pickleball";
import {
  authApi,
  courtsApi,
  dashboardApi,
  eventsApi,
  gamesApi,
  matchupsApi,
  queueApi,
  type DashboardSnapshot,
} from "@/services/api";
import {
  AlertBanner,
  Button,
  ConfirmDialog,
} from "@/components/ui/Primitives";
import { CourtsSection } from "@/components/admin/CourtsSection";
import {
  PendingApprovalsSection,
  UpNextSection,
} from "@/components/admin/UpNextSection";
import {
  AddToQueueForm,
  QueueAndGamesGrid,
} from "@/components/admin/QueueAndRegisterSection";
import {
  AssignModal,
  FinishGameModal,
  FormMatchupModal,
  PlayerQrCodeModal,
} from "@/components/admin/Modals";
import {
  AnalyticsView,
  HistoryView,
  RankingsView,
} from "@/components/admin/SubViews";
import { EventStandingsView } from "@/components/admin/EventStandingsView";
import { EventPlayPanel } from "@/components/admin/EventPlayPanel";
import {
  BarChart3,
  CalendarDays,
  History,
  LayoutDashboard,
  RefreshCw,
  LogOut,
  Trophy,
} from "lucide-react";

const POLL_MS = 5 * 60 * 1000;

export type DashboardTab = "dashboard" | "events" | "rankings" | "history" | "analytics";

interface Notice {
  type: "success" | "error";
  text: string;
}

export default function AdminDashboard({
  initialSnapshot,
  initialTab = "dashboard",
  staffName = "Staff",
}: {
  initialSnapshot?: DashboardSnapshot | null;
  initialTab?: DashboardTab;
  staffName?: string;
}) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(
    initialSnapshot ?? {
      courts: [],
      queue: [],
      pending: [],
      activeGames: [],
      finishedGames: [],
      upNext: [],
      players: [],
      analytics: {
        total_players: 0,
        completed_games: 0,
        active_games: 0,
        waiting_count: 0,
        pending_count: 0,
        court_utilization_pct: 0,
        avg_wait_minutes: 0,
        skill_breakdown: {
          beginner: 0,
          intermediate: 0,
          advanced: 0,
          pro: 0,
        },
        recent_points_scored: 0,
      },
    },
  );

  const [loading, setLoading] = useState(!initialSnapshot);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [autoSync, setAutoSync] = useState(true);
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [events, setEvents] = useState<PickleballEvent[]>([]);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);
  const [detailsLoaded, setDetailsLoaded] = useState(initialTab !== "dashboard");

  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  // Interactive modal states
  const [assign, setAssign] = useState<{ courtId: number | null } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<QueueEntry | null>(null);
  const [finishTarget, setFinishTarget] = useState<Game | null>(null);
  const [formMatchup, setFormMatchup] = useState(false);
  const [approveTarget, setApproveTarget] = useState<QueueEntry | null>(null);
  const [qrFor, setQrFor] = useState<Player | null>(null);

  const syncEvents = useCallback((nextEvents: PickleballEvent[]) => {
    setEvents(nextEvents);
    setActiveEventId((current) => {
      const currentIsActive = nextEvents.some((event) => event.id === current && event.status === "active");
      return currentIsActive ? current : nextEvents.find((event) => event.status === "active")?.id ?? null;
    });
  }, []);

  const refreshAll = useCallback(async (includeDetails = false, requestedEventId?: number | null) => {
    try {
      const fresh = await dashboardApi.snapshot(includeDetails, requestedEventId === undefined ? activeEventId : requestedEventId);
      setSnapshot((previous) => {
        if (includeDetails) {
          return fresh;
        }

        const previousPlayers = new Map(previous.players.map((player) => [player.id, player] as const));
        const players = fresh.players.map((player) => {
          const previousPlayer = previousPlayers.get(player.id);
          return previousPlayer
            ? {
                ...player,
                wins: previousPlayer.wins,
                losses: previousPlayer.losses,
                draws: previousPlayer.draws,
                rank: previousPlayer.rank,
                point_diff: previousPlayer.point_diff,
                total_points: previousPlayer.total_points,
                win_rate: previousPlayer.win_rate,
                avg_seconds: previousPlayer.avg_seconds,
              }
            : player;
        }).sort((first, second) =>
          (first.rank ?? Number.MAX_SAFE_INTEGER) - (second.rank ?? Number.MAX_SAFE_INTEGER)
          || first.name.localeCompare(second.name),
        );
        return {
          ...fresh,
          players,
          finishedGames: previous.finishedGames,
          analytics: {
            ...fresh.analytics,
            recent_points_scored: previous.analytics.recent_points_scored,
          },
        };
      });
      setRefreshError(null);
    } catch (err) {
      setRefreshError(
        err instanceof Error ? err.message : "Unable to sync court state.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeEventId]);

  useEffect(() => {
    let mounted = true;
    void eventsApi.list().then((fresh) => {
      if (!mounted) return;
      syncEvents(fresh);
      const selectedActiveId = fresh.find((event) => event.id === activeEventId && event.status === "active")?.id
        ?? fresh.find((event) => event.status === "active")?.id
        ?? null;
      void refreshAll(false, selectedActiveId);
    }).catch((error) => {
      if (mounted) setNotice({ type: "error", text: error instanceof Error ? error.message : "Could not load events." });
    });
    return () => { mounted = false; };
  }, [activeEventId, refreshAll, syncEvents]);

  useEffect(() => {
    if (!initialSnapshot) {
      void Promise.resolve().then(() => refreshAll());
    }
  }, [initialSnapshot, refreshAll]);

  useEffect(() => {
    if (!detailsLoaded) {
      void Promise.resolve().then(() => refreshAll(true)).then(() => setDetailsLoaded(true));
    }
  }, [detailsLoaded, refreshAll]);

  useEffect(() => {
    if (!autoSync) return;
    const id = setInterval(() => refreshAll(activeTab !== "dashboard"), POLL_MS);
    return () => clearInterval(id);
  }, [activeTab, autoSync, refreshAll]);

  const availableCourts = snapshot.courts.filter(
    (c) => c.status === "available",
  );
  const eligible = snapshot.queue.filter((entry) => entry.status === "waiting");
  const eventQueueCount = activeEventId === null
    ? 0
    : snapshot.queue.filter((entry) => entry.event_id === activeEventId && (entry.status === "waiting" || entry.status === "called")).length;
  const selectedEvent = events.find((event) => event.id === activeEventId);
  const legacyEventId = events.find((event) => event.name.trim().toLowerCase() === "legacy event")?.id;
  const dailyHistoryGames = snapshot.finishedGames.filter((game) =>
    game.event_id === null || game.event_id === undefined || game.event_id === legacyEventId,
  );
  const activeEventGames = snapshot.activeGames.filter((game) => game.event_id === activeEventId).length;
  const canStartNextMatchup = availableCourts.length > 0
    && activeEventId !== null
    && selectedEvent !== undefined
    && activeEventGames < selectedEvent.court_count;
  const canAssign = availableCourts.length > 0 && eligible.length >= 2 && activeEventId !== null;

  async function run(
    action: () => Promise<unknown>,
    successText?: string,
    includeDetails = false,
  ): Promise<boolean> {
    setBusy(true);
    setNotice(null);
    try {
      await action();
      if (successText) {
        setNotice({ type: "success", text: successText });
      }
      await refreshAll(includeDetails);
      return true;
    } catch (e) {
      setNotice({
        type: "error",
        text: e instanceof Error ? e.message : "Something went wrong.",
      });
      await refreshAll(includeDetails);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function openAssign(courtId: number | null) {
    setNotice(null);
    setAssign({ courtId });
  }

  async function handleAssign(
    courtId: number,
    assignments: { queue_id: number; side: 0 | 1 }[],
  ) {
    const ok = await run(
      () =>
        gamesApi.assign({
          court_id: courtId,
          event_id: activeEventId!,
          assignments,
        }),
      "Match assigned — live rally started on court!",
    );
    if (ok) setAssign(null);
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    await run(
      () => queueApi.cancel(cancelTarget.id),
      `Queue #${cancelTarget.queue_number} removed.`,
    );
    setCancelTarget(null);
  }

  function handleCancelQueueEntry(entry: QueueEntry) {
    if (entry.event_id !== null && entry.event_id !== undefined) {
      void run(
        () => queueApi.cancel(entry.id),
        `${entry.player?.name ?? "Player"} removed from this event queue.`,
      );
      return;
    }

    setCancelTarget(entry);
  }

  async function clearActiveEventQueue() {
    if (!activeEventId || eventQueueCount === 0) return;
    const eventName = selectedEvent?.name ?? "this event";
    if (!window.confirm(`Remove all ${eventQueueCount} waiting and on-deck players from ${eventName}? Players in active games and completed game history will stay untouched.`)) {
      return;
    }
    await run(
      () => eventsApi.clearQueue(activeEventId),
      "Cleared the event queue. Players in active games and completed history were left alone.",
    );
  }

  async function confirmFinish(
    teamAScore: number,
    teamBScore: number,
    requeuePlayerIds: number[],
  ) {
    if (!finishTarget) return;
    const ok = await run(
      () =>
        gamesApi.finish(
          finishTarget.id,
          teamAScore,
          teamBScore,
          requeuePlayerIds,
        ),
      requeuePlayerIds.length > 0
        ? `Match recorded (${teamAScore}-${teamBScore}). ${requeuePlayerIds.length} player(s) rejoined the queue.`
        : `Match recorded (${teamAScore}-${teamBScore}). Court is now open.`,
      true,
    );
    if (ok) setFinishTarget(null);
  }

  async function handleAddToQueue(data: JoinQueuePayload) {
    setBusy(true);
    setNotice(null);
    try {
      if (!activeEventId) {
        throw new Error("Select an active event before checking a player into the queue.");
      }
      const entry = await queueApi.join({ ...data, event_id: activeEventId });
      await refreshAll();
      setNotice({
        type: "success",
        text: `${entry.player?.name ?? "Player"} added to queue (#${entry.queue_number}).`,
      });
      if (entry.player && !data.player_id) {
        setQrFor(entry.player);
      }
    } catch (e) {
      setNotice({
        type: "error",
        text: e instanceof Error ? e.message : "Could not add player.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleFormMatchup(
    assignments: { queue_id: number; side: 0 | 1 }[],
  ) {
    const ok = await run(
      () => matchupsApi.form(assignments),
      "Matchup formed — staged on deck.",
    );
    if (ok) setFormMatchup(false);
  }

  async function handleApprove(entryId: number) {
    await run(
      () => queueApi.approve(entryId, activeEventId),
      "Walk-in approved — added to live waiting queue.",
    );
  }

  function requestApprove(entry: QueueEntry) {
    if (entry.possible_matches && entry.possible_matches.length > 0) {
      setApproveTarget(entry);
    } else {
      handleApprove(entry.id);
    }
  }

  async function handleReject(entryId: number) {
    await run(() => queueApi.reject(entryId), "Walk-in registration rejected.");
  }

  async function handleLink(entryId: number, playerId: number) {
    await run(
      () => queueApi.linkPlayer(entryId, playerId),
      "Linked to existing club profile — ready to approve.",
    );
  }

  async function handleSmartForm(matchSize: 2 | 4) {
    if (!activeEventId) {
      setNotice({ type: "error", text: "Activate and select an event before forming a smart matchup." });
      return;
    }
    await run(
      () => matchupsApi.smartForm(matchSize, activeEventId),
      `Smart ${matchSize === 2 ? "1v1 Singles" : "2v2 Doubles"} balanced matchup formed!`,
    );
  }

  async function handleStartMatchup(matchup: Matchup, courtId?: number) {
    if (!activeEventId) {
      setNotice({ type: "error", text: "Activate an event before starting new games." });
      return;
    }
    await run(
      () => matchupsApi.start(matchup.id, activeEventId, courtId),
      "On-deck matchup launched onto open court!",
    );
  }

  async function handleCancelMatchup(matchup: Matchup) {
    await run(
      () => matchupsApi.cancel(matchup.id),
      "Staged matchup dissolved — players returned to queue.",
    );
  }

  async function handleLiveScoreChange(
    game: Game,
    nextA: number,
    nextB: number,
  ) {
    // Optimistic update for snappy courtroom feel
    setSnapshot((prev) => ({
      ...prev,
      courts: prev.courts.map((c) =>
        c.active_game?.id === game.id
          ? {
              ...c,
              active_game: {
                ...c.active_game,
                team_a_score: nextA,
                team_b_score: nextB,
              },
            }
          : c,
      ),
      activeGames: prev.activeGames.map((g) =>
        g.id === game.id
          ? { ...g, team_a_score: nextA, team_b_score: nextB }
          : g,
      ),
    }));
    if (nextA !== game.team_a_score) {
      await run(
        () => gamesApi.updateScore(game.id, 0, nextA > game.team_a_score ? 1 : -1),
        undefined,
        nextA >= 11 || nextB >= 11,
      );
    } else if (nextB !== game.team_b_score) {
      await run(
        () => gamesApi.updateScore(game.id, 1, nextB > game.team_b_score ? 1 : -1),
        undefined,
        nextA >= 11 || nextB >= 11,
      );
    }
  }

  async function handleLogout() {
    await authApi.logout().catch(() => null);
    window.location.assign("/");
  }

  const playingCount = snapshot.courts.filter((c) => c.status === "playing").length;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#DDF3E5_0%,_#F1F7F2_42%,_#F8FAF8_100%)] text-slate-900">
      {/* Sticky Precision Command Header */}
      <header className="sticky top-0 z-30 border-b border-[#2B6049] bg-[#173D2F]/95 text-white shadow-lg shadow-emerald-950/10 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Brand Logo + Live Pulse */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D8F36A] text-[#173D2F] shadow-xs">
              <svg viewBox="0 0 28 28" className="h-6 w-6">
                <circle
                  cx="14"
                  cy="14"
                  r="10"
                  fill="#173D2F"
                />
                <circle cx="11" cy="11" r="1.4" fill="#D8F36A" />
                <circle cx="17" cy="11" r="1.4" fill="#D8F36A" />
                <circle cx="14" cy="15" r="1.4" fill="#D8F36A" />
                <circle cx="10.5" cy="17.5" r="1.3" fill="#D8F36A" />
                <circle cx="17.5" cy="17.5" r="1.3" fill="#D8F36A" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  MJ Pickle Hub
                </h1>
                <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#D8F36A] ring-1 ring-inset ring-white/15 sm:inline-flex">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#D8F36A]" />
                  {playingCount} Live Rallies
                </span>
              </div>
              <p className="text-xs text-emerald-100/75">
                Pickleball courts, players &amp; queue
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs (Floor / Rankings / History / Analytics) */}
          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-black/15 p-1">
            {(
              [
                ["dashboard", "Court Floor", LayoutDashboard],
                ["events", "Events", CalendarDays],
                ["rankings", "Rankings", Trophy],
                ["history", "History", History],
                ["analytics", "Analytics", BarChart3],
              ] as const
            ).map(([tabKey, label, Icon]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => {
                  setActiveTab(tabKey);
                  void refreshAll(tabKey !== "dashboard");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === tabKey
                    ? "bg-[#D8F36A] text-[#173D2F] shadow-2xs"
                    : "text-emerald-50/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <label className="flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3 text-xs font-semibold text-emerald-50/85">
            Active event
            <select
              value={activeEventId ?? ""}
              onChange={(event) => {
                const nextEventId = Number(event.target.value) || null;
                setActiveEventId(nextEventId);
                void refreshAll(false, nextEventId);
              }}
              className="max-w-52 bg-transparent text-xs font-bold text-white outline-none [&>option]:text-slate-900"
              aria-label="Choose active event for new games"
            >
              <option value="">None selected</option>
              {events.filter((event) => event.status === "active").map((event) => (
                <option key={event.id} value={event.id}>{event.name}</option>
              ))}
            </select>
          </label>

          {/* Auto-Sync Control + Staff Switcher */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={loading}
              title="Refresh queue and approvals now"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 text-xs font-semibold text-emerald-50/85 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              <span className="hidden md:inline">Refresh</span>
            </button>
            <Link
              href="/player"
              className="inline-flex min-h-10 items-center rounded-xl border border-white/20 bg-white/5 px-3 text-xs font-semibold text-emerald-50/85 transition hover:bg-white/10 hover:text-white"
            >
              Player sign-up
            </Link>
            <button
              type="button"
              onClick={() => setAutoSync((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                autoSync
                  ? "border-[#D8F36A]/60 bg-[#D8F36A] text-[#173D2F]"
                  : "border-white/20 bg-white/5 text-emerald-50/70"
              }`}
              title="Toggle 5-minute dashboard refresh"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${autoSync ? "animate-spin" : ""}`}
                style={{ animationDuration: "6s" }}
              />
              <span className="hidden md:inline">
                {autoSync ? "Sync 5m" : "Sync Paused"}
              </span>
            </button>

            <span className="hidden max-w-40 truncate text-xs font-bold text-slate-700 sm:inline">
              {staffName}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-emerald-50/85 shadow-2xs transition hover:bg-white/10 hover:text-white"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-6 sm:px-6">
        {/* Top Operational KPI Strip + Quick Walk-In Kiosk Simulator */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Courts
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {playingCount}
              <span className="text-sm font-semibold text-slate-400">
                /{snapshot.courts.length}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Open Ready
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600">
              {availableCourts.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Waiting Queue
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-sky-600">
              {snapshot.queue.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              On-Deck Matchups
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {snapshot.upNext.length}
            </p>
          </div>

        </div>

        {/* Status Feedback Alerts */}
        {notice && !assign && !finishTarget && !formMatchup && (
          <AlertBanner type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.text}
          </AlertBanner>
        )}
        {refreshError && (
          <AlertBanner type="error">
            Live sync issue: {refreshError}
          </AlertBanner>
        )}

        {/* Active View Switcher */}
        {activeTab === "events" ? (
          <EventStandingsView activeEventId={activeEventId} onEventsChanged={syncEvents} />
        ) : activeTab === "rankings" ? (
          <RankingsView
            players={snapshot.players}
            busy={busy}
            onShowQr={(player) => setQrFor(player)}
            onQuickQueue={(player) =>
              handleAddToQueue({
                player_id: player.id,
                match_type: "any",
              })
            }
          />
        ) : activeTab === "history" ? (
          <HistoryView games={dailyHistoryGames} />
        ) : activeTab === "analytics" ? (
          <AnalyticsView analytics={snapshot.analytics} />
        ) : (
          <>
            {/* 1. Pending Walk-In Approvals with Duplicate Match Detection */}
            <PendingApprovalsSection
              pending={snapshot.pending}
              busy={busy}
              onApprove={requestApprove}
              onReject={handleReject}
              onLink={handleLink}
            />

            {/* 2. Centerpiece Live Mini Pickleball Courts Grid */}
            <CourtsSection
              courts={snapshot.courts}
              loading={loading}
              busy={busy}
              canAssign={canAssign}
              nextMatchup={snapshot.upNext[0] ?? null}
              onAssign={(cid) => openAssign(cid)}
              onQuickStartMatchup={handleStartMatchup}
              onSetStatus={(court: Court, status) =>
                run(
                  () => courtsApi.setStatus(court.id, status),
                  status === "maintenance"
                    ? `${court.name} placed on maintenance.`
                    : `${court.name} reopened and ready for play.`,
                )
              }
              onLiveScoreChange={handleLiveScoreChange}
              onFinishGame={setFinishTarget}
              onAddCourt={(name) =>
                run(() => courtsApi.create(name), `${name} added to floor.`)
              }
            />

            {/* 3. Event check-in, queue fairness, rounds, and substitutions */}
            <EventPlayPanel
              eventId={activeEventId}
              players={snapshot.players}
              queue={snapshot.queue}
              games={snapshot.activeGames}
              onRefresh={() => refreshAll(true)}
              onManualAssign={() => openAssign(null)}
            />

            {/* 4. Up Next On-Deck Matchups Builder */}
            <UpNextSection
              matchups={snapshot.upNext}
              loading={loading}
              busy={busy}
              canStart={canStartNextMatchup}
              queueCount={eligible.length}
              eventAutoQueue={activeEventId !== null}
              onFormMatchup={() => setFormMatchup(true)}
              onSmartForm={handleSmartForm}
              onStart={(m) => handleStartMatchup(m)}
              onCancel={handleCancelMatchup}
            />

            {/* 5. Register Walk-In / Returning Player Form */}
            <AddToQueueForm
              busy={busy}
              players={snapshot.players}
              onJoin={handleAddToQueue}
            />

            {/* 6. Waiting Queue + Active Matches Feed */}
            <QueueAndGamesGrid
              entries={eligible}
              games={snapshot.activeGames}
              loadingQueue={loading}
              loadingGames={loading}
              busy={busy}
              canAssign={canAssign}
              eventQueueCount={eventQueueCount}
              onAssign={() => openAssign(null)}
              onClearEventQueue={() => void clearActiveEventQueue()}
              onCancelEntry={handleCancelQueueEntry}
              onShowQr={(p) => setQrFor(p)}
              onFinishGame={setFinishTarget}
            />
          </>
        )}
      </main>

      {/* Modals & Dialogs */}
      {assign && (
        <AssignModal
          courts={availableCourts}
          entries={eligible}
          initialCourtId={assign.courtId}
          busy={busy}
          error={notice?.type === "error" ? notice.text : null}
          onSubmit={handleAssign}
          onClose={() => setAssign(null)}
        />
      )}

      {finishTarget && (
        <FinishGameModal
          game={finishTarget}
          busy={busy}
          error={notice?.type === "error" ? notice.text : null}
          onSubmit={confirmFinish}
          onClose={() => setFinishTarget(null)}
        />
      )}

      {formMatchup && (
        <FormMatchupModal
          entries={eligible}
          busy={busy}
          error={notice?.type === "error" ? notice.text : null}
          onSubmit={handleFormMatchup}
          onClose={() => setFormMatchup(false)}
        />
      )}

      {qrFor && qrFor.qr_token && (
        <PlayerQrCodeModal
          playerName={qrFor.name}
          qrToken={qrFor.qr_token}
          onClose={() => setQrFor(null)}
        />
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        danger
        busy={busy}
        title="Remove player from waiting queue?"
        message={`${cancelTarget?.player?.name ?? "This player"} (#${cancelTarget?.queue_number}) will be removed from the active queue.`}
        confirmLabel="Remove entry"
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmDialog
        open={!!approveTarget}
        busy={busy}
        title="Possible duplicate club member"
        message={
          approveTarget?.possible_matches?.[0]
            ? `${approveTarget.player?.name} matches returning member ${approveTarget.possible_matches[0].name} (${approveTarget.possible_matches[0].wins}W-${approveTarget.possible_matches[0].losses}L). Approving creates a separate record. Click "Same person" on the card first if this is the returning player.`
            : "Approve this player into the waiting queue?"
        }
        confirmLabel="Approve as new guest"
        onConfirm={async () => {
          if (approveTarget) await handleApprove(approveTarget.id);
          setApproveTarget(null);
        }}
        onCancel={() => setApproveTarget(null)}
      />
    </div>
  );
}
