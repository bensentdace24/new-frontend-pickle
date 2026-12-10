"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { eventsApi } from "@/services/api";
import type { EventGame, EventPlayPlayer, EventStanding, EventTiebreaker, PickleballEvent } from "@/types/pickleball";
import { Button } from "@/components/ui/Primitives";
import { ArrowDown, ArrowUp, Check, Plus, RefreshCw, Trophy } from "lucide-react";

const DEFAULT_TIEBREAKERS: EventTiebreaker[] = [
  "win_percentage",
  "average_point_gap",
  "average_points_allowed",
];
const TIEBREAKER_LABELS: Record<EventTiebreaker, string> = {
  win_percentage: "Win percentage",
  average_point_gap: "Average point gap",
  average_points_allowed: "Average points allowed",
};

function eventStatusLabel(status: PickleballEvent["status"]): string {
  return status === "closed" ? "finished" : status;
}

function manilaDateTimeToUtc(value: string): string {
  return new Date(`${value}:00+08:00`).toISOString();
}

export function EventStandingsView({
  activeEventId,
  onEventsChanged,
}: {
  activeEventId: number | null;
  onEventsChanged: (events: PickleballEvent[]) => void;
}) {
  const [events, setEvents] = useState<PickleballEvent[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(activeEventId);
  const [standings, setStandings] = useState<EventStanding[]>([]);
  const [games, setGames] = useState<EventGame[]>([]);
  const [skillLevel, setSkillLevel] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadedStandingsFor, setLoadedStandingsFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [cancelUnfinished, setCancelUnfinished] = useState(false);
  const [corrections, setCorrections] = useState<Record<number, { a: string; b: string; teamA: number[]; teamB: number[]; reason: string }>>({});
  const [courtFilter, setCourtFilter] = useState("all");
  const [playerFilter, setPlayerFilter] = useState("all");
  const [closePreview, setClosePreview] = useState<Awaited<ReturnType<typeof eventsApi.playState>>["close_preview"] | null>(null);
  const [eventPlayers, setEventPlayers] = useState<EventPlayPlayer[]>([]);
  const [newEvent, setNewEvent] = useState({
    name: "",
    starts_at: "",
    ends_at: "",
    target_score: "11",
    win_by_2: false,
    court_count: "4",
    use_skill_levels: false,
    tiebreaker_order: DEFAULT_TIEBREAKERS,
  });

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedId) ?? null,
    [events, selectedId],
  );
  const visibleStandings = selectedId ? standings : [];
  const visibleGames = selectedId ? games.filter((game) =>
    (courtFilter === "all" || game.court_id === Number(courtFilter))
    && (playerFilter === "all" || [...game.team_a.players, ...game.team_b.players].some((player) => player.id === Number(playerFilter))),
  ) : [];
  const historyPlayers = [...new Map([
    ...games.flatMap((game) => [...game.team_a.players, ...game.team_b.players]),
    ...eventPlayers.map((player) => ({ id: player.player_id, name: player.name ?? `Player #${player.player_id}` })),
  ].map((player) => [player.id, player])).values()];
  const standingsKey = selectedId ? `${selectedId}:${skillLevel}` : null;
  const isDataLoading = loading || (standingsKey !== null && loadedStandingsFor !== standingsKey);

  async function reloadEvents(preferredId?: number | null) {
    const fresh = await eventsApi.list();
    setEvents(fresh);
    onEventsChanged(fresh);
    const nextId = preferredId && fresh.some((event) => event.id === preferredId)
      ? preferredId
      : activeEventId && fresh.some((event) => event.id === activeEventId)
        ? activeEventId
        : fresh[0]?.id ?? null;
    setSelectedId(nextId);
  }

  const reloadEventData = useCallback(async (eventId: number, skill: string) => {
    const [standingResponse, eventGames, playState] = await Promise.all([
      eventsApi.standings(eventId, skill),
      eventsApi.games(eventId),
      eventsApi.playState(eventId),
    ]);
    setStandings(standingResponse.standings);
    setGames(eventGames);
    setEventPlayers(playState.players);
  }, []);

  useEffect(() => {
    let mounted = true;
    void eventsApi.list()
      .then((fresh) => {
        if (!mounted) return;
        setEvents(fresh);
        onEventsChanged(fresh);
        setSelectedId((current) => activeEventId ?? current ?? fresh[0]?.id ?? null);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load events."))
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [activeEventId, onEventsChanged]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    let mounted = true;
    void Promise.resolve()
      .then(() => reloadEventData(selectedId, skillLevel))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load event standings."))
      .finally(() => { if (mounted) setLoadedStandingsFor(`${selectedId}:${skillLevel}`); });
    return () => { mounted = false; };
  }, [reloadEventData, selectedId, skillLevel]);

  useEffect(() => {
    if (!selectedEvent?.use_skill_levels && skillLevel !== "all") {
      setSkillLevel("all");
    }
  }, [selectedEvent?.use_skill_levels, skillLevel]);

  async function perform(action: () => Promise<unknown>, successMessage: string, preferredId?: number | null) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      await reloadEvents(preferredId);
      if (selectedId) await reloadEventData(preferredId ?? selectedId, skillLevel);
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The event update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const created = await eventsApi.create({
        name: newEvent.name,
        starts_at: manilaDateTimeToUtc(newEvent.starts_at),
        ends_at: manilaDateTimeToUtc(newEvent.ends_at),
        target_score: Number(newEvent.target_score),
        win_by_2: newEvent.win_by_2,
        court_count: Number(newEvent.court_count),
        use_skill_levels: newEvent.use_skill_levels,
        tiebreaker_order: newEvent.tiebreaker_order,
      });
      await reloadEvents(created.id);
      setMessage("Event created. Activate it before starting new games.");
      setNewEvent((current) => ({ ...current, name: "" }));
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "The event could not be created.");
    } finally {
      setSaving(false);
    }
  }

  async function saveCorrection(game: EventGame) {
    const correction = corrections[game.id];
    if (!selectedId || !correction) return;
    await perform(
      async () => {
        await eventsApi.correctGame(selectedId, game.id, {
          team_a_score: Number(correction.a), team_b_score: Number(correction.b),
          team_a_player_ids: correction.teamA, team_b_player_ids: correction.teamB, reason: correction.reason,
        });
        await reloadEventData(selectedId, skillLevel);
      },
      "Score correction saved with an audit record.",
      selectedId,
    );
  }

  async function prepareClose() {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      const state = await eventsApi.playState(selectedId);
      setClosePreview(state.close_preview);
    } catch (previewError) {
      setError(previewError instanceof Error ? previewError.message : "Could not load the close preview.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelSelectedEvent() {
    if (!selectedEvent || !window.confirm(`Cancel “${selectedEvent.name}”? Its unfinished games will be cancelled, courts released, and remaining event players removed from the queue.`)) {
      return;
    }
    await perform(
      () => eventsApi.cancel(selectedEvent.id),
      "Event cancelled. Its active games, staged matchups, and remaining queue were closed.",
      selectedEvent.id,
    );
  }

  function moveTiebreaker(index: number, direction: -1 | 1) {
    setNewEvent((current) => {
      const next = [...current.tiebreaker_order];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, tiebreaker_order: next };
    });
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Event standings</h2>
          <p className="mt-1 text-sm text-slate-600">Each event starts fresh. Scores and player skill are read from that event’s matches.</p>
        </div>
        <label className="grid gap-1 text-xs font-semibold text-slate-600">
          Selected event
          <select
            value={selectedId ?? ""}
            onChange={(event) => setSelectedId(Number(event.target.value) || null)}
            className="min-h-10 min-w-56 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          >
            <option value="">Choose an event</option>
            {events.map((event) => <option key={event.id} value={event.id}>{event.name} · {eventStatusLabel(event.status)}</option>)}
          </select>
        </label>
      </div>

      {(error || message) && (
        <div role={error ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
          {error ?? message}
        </div>
      )}

      {selectedEvent && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-[#173D2F] p-4 text-white">
          <div>
            <div className="flex items-center gap-2"><h3 className="text-base font-bold">{selectedEvent.name}</h3><span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold capitalize">{eventStatusLabel(selectedEvent.status)}</span></div>
            <p className="mt-1 text-xs text-emerald-50/75">{new Date(selectedEvent.starts_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" })} – {new Date(selectedEvent.ends_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" })} · {selectedEvent.court_count} courts · First to {selectedEvent.target_score}{selectedEvent.win_by_2 ? " · win by 2" : ""} · Continues until an admin finishes or cancels it</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-emerald-50"><input type="checkbox" checked={selectedEvent.use_skill_levels} disabled={saving || selectedEvent.status === "closed" || selectedEvent.status === "cancelled" || (selectedEvent.games_count ?? 0) > 0} onChange={(event) => void perform(() => eventsApi.update(selectedEvent.id, { use_skill_levels: event.target.checked }), "Event skill setting updated.", selectedEvent.id)} />Use skill levels{(selectedEvent.games_count ?? 0) > 0 && <span className="text-emerald-100/70">(locked after games start)</span>}</label>
            {selectedEvent.status === "upcoming" && <Button size="sm" variant="success" disabled={saving} onClick={() => void perform(() => eventsApi.activate(selectedEvent.id), "Event activated. New matches can now be assigned to it.", selectedEvent.id)}>Activate event</Button>}
            {selectedEvent.status !== "closed" && selectedEvent.status !== "cancelled" && (
              <>
                <Button size="sm" variant="success" disabled={saving} onClick={() => void prepareClose()}>Finish event</Button>
                <Button size="sm" variant="danger" disabled={saving} onClick={() => void cancelSelectedEvent()}>Cancel event</Button>
              </>
            )}
          </div>
        </div>
      )}

      {closePreview && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="finish-event-title">
          <div className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
            <div><h3 id="finish-event-title" className="text-lg font-extrabold text-slate-900">Review before finishing</h3><p className="text-sm text-slate-600">Last fully completed round: {closePreview.last_fully_completed_round}</p></div>
            <p className="text-sm text-slate-700">Played fewer games: {closePreview.fewer_games.map((player) => `${player.name} (${player.games_played})`).join(", ") || "None"}</p>
            <p className="text-sm text-slate-700">Played more games: {closePreview.more_games.map((player) => `${player.name} (${player.games_played})`).join(", ") || "None"}</p>
            <p className="text-xs text-slate-500">Finishing closes the event queue and staged matchups. Active games must be finished or cancelled first.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" disabled={saving} onClick={() => setClosePreview(null)}>Keep event open</Button>
              <label className="flex items-center gap-2 text-xs text-rose-800"><input type="checkbox" checked={cancelUnfinished} onChange={(event) => setCancelUnfinished(event.target.checked)} />Cancel unfinished games</label>
              <Button size="sm" variant="success" disabled={saving} onClick={() => void perform(() => eventsApi.close(selectedEvent.id, cancelUnfinished), "Event finished. Its remaining event queue and staged matchups were closed.", selectedEvent.id).then(() => setClosePreview(null))}>Finish event</Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2"><Trophy className="h-4 w-4 text-emerald-800" /><span className="text-sm font-bold text-slate-800">Completed matches only</span>{selectedEvent && <span className="text-xs text-slate-500">{selectedEvent.tiebreaker_order.map((item, index) => `${index + 1}. ${TIEBREAKER_LABELS[item]}`).join(" · ")}</span>}</div>
        {selectedEvent?.use_skill_levels && <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Skill level
          <select value={skillLevel} onChange={(event) => setSkillLevel(event.target.value)} className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-emerald-700">
            <option value="all">All skills</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="pro">Pro</option><option value="unrated">Unrated</option>
          </select>
        </label>}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Rank</th><th className="px-4 py-3">Player</th><th className="px-4 py-3">Record</th><th className="px-4 py-3">Win %</th><th className="px-4 py-3">Avg gap / game</th><th className="px-4 py-3">Avg allowed</th><th className="px-4 py-3">Avg time</th><th className="px-4 py-3">Awards</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {visibleStandings.map((row) => <tr key={row.player_id}>
              <td className="px-4 py-3 font-mono font-bold text-emerald-900">#{row.rank}</td>
              <td className="px-4 py-3"><span className="font-semibold text-slate-900">{row.name}</span><span className="ml-2 text-xs text-slate-500">{row.games_played} games</span>{selectedEvent?.use_skill_levels && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">{row.skill_level ?? "Unrated"}</span>}</td>
              <td className="px-4 py-3 tabular-nums text-slate-700">{row.wins}–{row.losses}–{row.draws}</td>
              <td className="px-4 py-3 tabular-nums font-semibold text-slate-800">{row.win_percentage.toFixed(1)}%</td>
              <td className={`px-4 py-3 tabular-nums font-semibold ${row.average_point_gap >= 0 ? "text-emerald-800" : "text-rose-700"}`}>{row.average_point_gap > 0 ? "+" : ""}{row.average_point_gap.toFixed(2)}</td>
              <td className="px-4 py-3 tabular-nums text-slate-700">{row.average_points_allowed.toFixed(2)}</td>
              <td className="px-4 py-3 tabular-nums text-slate-700">{row.average_seconds === null ? "—" : `${Math.floor(row.average_seconds / 60)}:${String(row.average_seconds % 60).padStart(2, "0")}`}</td>
              <td className="px-4 py-3 text-xs font-semibold"><span className="text-emerald-800">Eligible</span></td>
            </tr>)}
            {!isDataLoading && selectedId && visibleStandings.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">No completed event matches yet. Standings will appear when the first game is recorded.</td></tr>}
            {!isDataLoading && !selectedId && <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">Create an event or choose one above to view its standings.</td></tr>}
            {isDataLoading && <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-500"><RefreshCw className="mr-2 inline h-4 w-4 animate-spin" />Loading event data…</td></tr>}
          </tbody>
        </table>
      </div>

      {selectedEvent && (
        <details className="rounded-2xl border border-slate-200 bg-white p-4">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
            <span>
              <span className="block text-sm font-bold text-slate-900">Match history</span>
              <span className="mt-0.5 block text-xs font-normal text-slate-500">Scores, lineups, game times, and admin corrections</span>
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold tabular-nums text-emerald-900">{visibleGames.length} {visibleGames.length === 1 ? "game" : "games"}</span>
          </summary>
          <div className="mt-4 flex flex-wrap items-end gap-3 border-y border-slate-100 py-3">
            <label className="grid min-w-40 gap-1 text-xs font-semibold text-slate-600">Court<select value={courtFilter} onChange={(event) => setCourtFilter(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"><option value="all">All courts</option>{[...new Map(games.map((game) => [game.court_id, game.court])).values()].map((court) => <option key={court.id} value={court.id}>{court.name}</option>)}</select></label>
            <label className="grid min-w-48 gap-1 text-xs font-semibold text-slate-600">Player<select value={playerFilter} onChange={(event) => setPlayerFilter(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"><option value="all">All players</option>{historyPlayers.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></label>
          </div>
          <div className="mt-3 space-y-3">
            {visibleGames.map((game) => {
              const correction = corrections[game.id] ?? { a: String(game.team_a.points ?? 0), b: String(game.team_b.points ?? 0), teamA: game.team_a.players.map((player) => player.id), teamB: game.team_b.players.map((player) => player.id), reason: "" };
              const teamA = game.team_a.players.map((player) => player.name).join(" & ");
              const teamB = game.team_b.players.map((player) => player.name).join(" & ");
              const time = (value: string | null) => value ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(value)) : "Time unavailable";
              const winner = game.team_a.result === "win" ? teamA : game.team_b.result === "win" ? teamB : null;
              const teamAPlayers = game.team_a.players.length;
              const teamBPlayers = game.team_b.players.length;
              return <article key={game.id} className={`rounded-xl border p-4 ${game.status === "cancelled" ? "border-slate-200 bg-slate-50/70" : "border-slate-200 bg-white"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{game.court.name}<span className="mx-2 font-normal text-slate-300">·</span>Game {game.game_number}</p>
                    <p className="mt-1 text-xs tabular-nums text-slate-500">{time(game.started_at)} – {time(game.ended_at)} <span className="text-slate-300">·</span> Asia/Manila</p>
                  </div>
                  {game.status === "completed" ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold capitalize text-emerald-800">Completed</span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold capitalize text-slate-700">Cancelled</span>
                  )}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
                    <div className={`min-w-0 rounded-lg px-3 py-2 ${game.status === "completed" && game.team_a.result === "win" ? "bg-emerald-50" : "bg-slate-50"}`}>
                      <p className="break-words text-sm font-semibold text-slate-900">{teamA || "Players unavailable"}</p>
                      {teamAPlayers > 0 && <p className="mt-0.5 text-[11px] text-slate-500">Team A</p>}
                    </div>
                    <span className="px-1 text-center text-xs font-bold uppercase tracking-wide text-slate-400">vs</span>
                    <div className={`min-w-0 rounded-lg px-3 py-2 ${game.status === "completed" && game.team_b.result === "win" ? "bg-emerald-50" : "bg-slate-50"}`}>
                      <p className="break-words text-sm font-semibold text-slate-900">{teamB || "Players unavailable"}</p>
                      {teamBPlayers > 0 && <p className="mt-0.5 text-[11px] text-slate-500">Team B</p>}
                    </div>
                  </div>
                  {game.status === "completed" ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:min-w-40 sm:flex-col sm:items-end sm:gap-0">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Final score</span>
                      <span className="font-mono text-xl font-extrabold tabular-nums text-slate-900">{game.team_a.points}–{game.team_b.points}</span>
                    </div>
                  ) : <p className="rounded-lg bg-slate-200/70 px-3 py-2 text-center text-xs font-semibold text-slate-600">No score recorded</p>}
                </div>

                {game.status === "completed" && <p className="mt-3 text-xs text-slate-600">Winner: <span className="font-semibold text-emerald-900">{winner ?? "No winner recorded"}</span></p>}

                {game.status === "completed" && <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-xs font-bold text-emerald-900 underline decoration-emerald-200 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">Corrections and audit {game.corrections?.length ? `(${game.corrections.length})` : "· Edit game"}</summary>
                  <div className="mt-3 space-y-3">
                    {game.corrections?.map((audit, index) => <div key={`${game.id}-audit-${index}`} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                      <p className="font-bold">Correction by {audit.admin ?? "Admin"} <span className="font-normal">· {new Date(audit.at).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</span></p>
                      <p className="mt-1">{audit.reason}</p>
                      <p className="mt-2 break-words">Score {audit.old_scores.team_a_score}–{audit.old_scores.team_b_score} → {audit.new_scores.team_a_score}–{audit.new_scores.team_b_score}; lineup A [{audit.old_players?.team_a.join(", ") ?? "not recorded"}] / B [{audit.old_players?.team_b.join(", ") ?? "not recorded"}] → A [{audit.new_players?.team_a.join(", ") ?? "not recorded"}] / B [{audit.new_players?.team_b.join(", ") ?? "not recorded"}].</p>
                    </div>)}
                    <form onSubmit={(event) => { event.preventDefault(); void saveCorrection(game); }} className="space-y-3 rounded-lg bg-slate-50 p-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[0, 1].map((side) => <label key={side} className="grid gap-1.5 text-xs font-semibold text-slate-700">Team {side === 0 ? "A" : "B"} players<select multiple size={3} value={(side === 0 ? correction.teamA : correction.teamB).map(String)} onChange={(event) => {
                          const ids = Array.from(event.currentTarget.selectedOptions).map((option) => Number(option.value));
                          setCorrections((previous) => ({ ...previous, [game.id]: { ...correction, [side === 0 ? "teamA" : "teamB"]: ids } }));
                        }} className="min-h-24 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20">{historyPlayers.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></label>)}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[120px_120px_minmax(180px,1fr)_auto] lg:items-end">
                        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">Team A score<input type="number" min={0} max={999} value={correction.a} onChange={(event) => setCorrections((previous) => ({ ...previous, [game.id]: { ...correction, a: event.target.value } }))} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" /></label>
                        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">Team B score<input type="number" min={0} max={999} value={correction.b} onChange={(event) => setCorrections((previous) => ({ ...previous, [game.id]: { ...correction, b: event.target.value } }))} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" /></label>
                        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">Reason for correction<input required minLength={5} value={correction.reason} onChange={(event) => setCorrections((previous) => ({ ...previous, [game.id]: { ...correction, reason: event.target.value } }))} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" placeholder="Why is this being corrected?" /></label>
                        <Button size="sm" variant="secondary" disabled={saving} className="min-h-10"><Check className="h-3.5 w-3.5" />Save correction</Button>
                      </div>
                    </form>
                  </div>
                </details>}
              </article>;
            })}
            {visibleGames.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center"><p className="text-sm font-semibold text-slate-800">No games match these filters</p><p className="mt-1 text-xs text-slate-500">Try another court or player, or clear the filters to see the full event history.</p></div>}
          </div>
        </details>
      )}

      <details className="rounded-2xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold text-slate-800">Create an event</summary>
        <form onSubmit={createEvent} className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold text-slate-600">Event name<input required maxLength={255} value={newEvent.name} onChange={(event) => setNewEvent((current) => ({ ...current, name: event.target.value }))} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900" /></label>
          <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 text-xs font-semibold text-slate-600">Starts<input required type="datetime-local" value={newEvent.starts_at} onChange={(event) => setNewEvent((current) => ({ ...current, starts_at: event.target.value }))} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900" /></label><label className="grid gap-1 text-xs font-semibold text-slate-600">Ends<input required type="datetime-local" min={newEvent.starts_at} value={newEvent.ends_at} onChange={(event) => setNewEvent((current) => ({ ...current, ends_at: event.target.value }))} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900" /></label></div>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">Target score<input required type="number" min={1} max={99} value={newEvent.target_score} onChange={(event) => setNewEvent((current) => ({ ...current, target_score: event.target.value }))} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900" /></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">Courts for this event<input required type="number" min={1} max={100} value={newEvent.court_count} onChange={(event) => setNewEvent((current) => ({ ...current, court_count: event.target.value }))} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900" /></label>
          <label className="flex min-h-10 items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={newEvent.win_by_2} onChange={(event) => setNewEvent((current) => ({ ...current, win_by_2: event.target.checked }))} />Require a two point lead</label>
          <label className="flex min-h-10 items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={newEvent.use_skill_levels} onChange={(event) => setNewEvent((current) => ({ ...current, use_skill_levels: event.target.checked }))} />Use skill levels for this event</label>
          <div className="md:col-span-2"><p className="mb-2 text-xs font-semibold text-slate-600">Tiebreaker order</p><ol className="space-y-2">{newEvent.tiebreaker_order.map((item, index) => <li key={item} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"><span><span className="mr-2 font-mono text-slate-400">{index + 1}.</span>{TIEBREAKER_LABELS[item]}</span><span className="flex gap-1"><button type="button" aria-label={`Move ${TIEBREAKER_LABELS[item]} up`} disabled={index === 0} onClick={() => moveTiebreaker(index, -1)} className="rounded-md p-1 hover:bg-slate-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button><button type="button" aria-label={`Move ${TIEBREAKER_LABELS[item]} down`} disabled={index === 2} onClick={() => moveTiebreaker(index, 1)} className="rounded-md p-1 hover:bg-slate-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button></span></li>)}</ol></div>
          <div className="md:col-span-2"><Button type="submit" disabled={saving}><Plus className="h-4 w-4" />Create upcoming event</Button></div>
        </form>
      </details>
    </section>
  );
}
