"use client";

import { useCallback, useEffect, useState } from "react";
import { eventsApi, gamesApi } from "@/services/api";
import type { EventPlayState, Game, Player, QueueEntry } from "@/types/pickleball";
import { Button } from "@/components/ui/Primitives";
import { ArrowRightLeft, RefreshCw, UserCheck, UserRoundX } from "lucide-react";

export function EventPlayPanel({
  eventId,
  players,
  queue,
  games,
  onRefresh,
  onManualAssign,
}: {
  eventId: number | null;
  players: Player[];
  queue: QueueEntry[];
  games: Game[];
  onRefresh: () => Promise<void>;
  onManualAssign: () => void;
}) {
  const [state, setState] = useState<EventPlayState | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [playerSearch, setPlayerSearch] = useState("");
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerMode, setNewPlayerMode] = useState(false);
  const [checkInSkill, setCheckInSkill] = useState("");
  const [continueWithScore, setContinueWithScore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!eventId) {
      setState(null);
      return;
    }
    const fresh = await eventsApi.playState(eventId);
    setState(fresh);
  }, [eventId]);

  useEffect(() => {
    if (!eventId) {
      return;
    }
    let mounted = true;
    void eventsApi.playState(eventId)
      .then((fresh) => { if (mounted) setState(fresh); })
      .catch((loadError) => { if (mounted) setError(loadError instanceof Error ? loadError.message : "Could not load event play state."); });
    return () => { mounted = false; };
  }, [eventId]);

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      await reload();
      await onRefresh();
      setMessage(success);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Event play update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function checkInPlayer() {
    if (!eventId) return;
    let duplicateCheckCancelled = false;
    await perform(async () => {
      if (!newPlayerMode) {
        await eventsApi.checkIn(eventId, Number(playerId), "doubles", state?.event.use_skill_levels ? checkInSkill : undefined);
        return;
      }
      let result = await eventsApi.quickCheckIn(eventId, {
        name: newPlayerName.trim(),
        skill_level: state?.event.use_skill_levels ? checkInSkill : undefined,
      });
      if (result.requires_confirmation) {
        const names = result.possible_duplicates?.map((player) => player.name).join(", ") ?? "a player with this name";
        if (!window.confirm(`Possible duplicate: ${names}. Create a separate player anyway?`)) {
          duplicateCheckCancelled = true;
          return;
        }
        result = await eventsApi.quickCheckIn(eventId, {
          name: newPlayerName.trim(),
          skill_level: state?.event.use_skill_levels ? checkInSkill : undefined,
          confirm_duplicate: true,
        });
      }
      if (result.requires_confirmation) throw new Error("Please confirm the possible duplicate before creating this player.");
    }, newPlayerMode
      ? "New player checked in. When four players are ready, their 2v2 matchup appears in Up Next."
      : "Player checked in. When four players are ready, their 2v2 matchup appears in Up Next.");
    if (duplicateCheckCancelled) {
      setMessage("No player was added because the possible duplicate was not confirmed.");
      return;
    }
    setPlayerId("");
    setPlayerSearch("");
    setNewPlayerName("");
    setNewPlayerMode(false);
  }

  if (!eventId) {
    return <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">Choose an active event to check players in and manage rounds.</section>;
  }

  const activePlayers = state?.players ?? [];
  const notCheckedIn = players.filter((player) => !activePlayers.some((participant) => participant.player_id === player.id && participant.checked_in));
  const matchingPlayers = notCheckedIn.filter((player) => player.name.toLowerCase().includes(playerSearch.toLowerCase().trim()));
  const waitingForReplacement = queue.filter((entry) => entry.status === "waiting" && entry.event_id === eventId);

  return (
    <section className="space-y-4 rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Event check-in &amp; court rotation</h3>
          {state ? <p className="mt-1 text-sm font-semibold text-emerald-900">Round {state.round.number}: {state.round.completed}/{state.round.total} completed <span className="font-normal text-slate-500">· Continues until an admin closes the event</span></p> : <p className="mt-1 text-sm text-slate-500">Loading round progress…</p>}
        </div>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void reload()}><RefreshCw className="h-3.5 w-3.5" />Refresh</Button>
      </div>

      {state?.estimate.warning && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">{state.estimate.warning}</div>}
      {state?.estimate.estimated_minutes !== null && state?.estimate.estimated_minutes !== undefined && <p className="text-xs text-slate-500">Estimated next-round time: about {state.estimate.estimated_minutes} minutes.</p>}
      {(error || message) && <div role={error ? "alert" : "status"} className={`rounded-xl border px-3 py-2 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>{error || message}</div>}

      <div className="grid gap-3 rounded-xl bg-slate-50 p-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-2 sm:grid-cols-[auto_1fr] sm:items-end">
          <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={newPlayerMode} onChange={(event) => { setNewPlayerMode(event.target.checked); setPlayerId(""); }} />New player</label>
          {newPlayerMode ? (
            <label className="grid gap-1 text-xs font-semibold text-slate-600">Player name<input value={newPlayerName} onChange={(event) => setNewPlayerName(event.target.value)} maxLength={255} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900" placeholder="Enter the player's name" /></label>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-semibold text-slate-600">Search registered players<input value={playerSearch} onChange={(event) => setPlayerSearch(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900" placeholder="Type a name" /></label>
              <label className="grid gap-1 text-xs font-semibold text-slate-600">Player<select value={playerId} onChange={(event) => setPlayerId(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"><option value="">Choose a player</option>{matchingPlayers.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></label>
            </div>
          )}
          {state?.event.use_skill_levels && <label className="grid gap-1 text-xs font-semibold text-slate-600">Event skill level<select required value={checkInSkill} onChange={(event) => setCheckInSkill(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"><option value="">Choose a level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="pro">Pro</option></select></label>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || (newPlayerMode ? newPlayerName.trim().length < 2 : !playerId) || (Boolean(state?.event.use_skill_levels) && !checkInSkill)} onClick={() => void checkInPlayer()}><UserCheck className="h-4 w-4" />Check in</Button>
          <Button variant="ghost" disabled={busy || waitingForReplacement.length < 2} onClick={onManualAssign}>Manual override</Button>
        </div>
      </div>

      <p className="text-xs text-slate-600">{waitingForReplacement.length} players waiting · Groups of four are automatically paired into Team A vs Team B in Up Next, even while every court is busy. Press Start Now when a court opens.</p>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="bg-slate-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-500">Checked-in players · {activePlayers.filter((player) => player.checked_in).length}</div>
          <div className="divide-y divide-slate-100">
            {activePlayers.filter((player) => player.checked_in || player.checked_out_at).map((participant) => (
              <div key={participant.player_id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <div className="min-w-0"><span className="font-semibold text-slate-900">{participant.name}</span><span className="ml-2 text-xs capitalize text-slate-500">{participant.catching_up ? "catching up" : participant.status} · {participant.games_played} games</span>{state?.event.use_skill_levels && <select aria-label={`Set ${participant.name ?? "player"} skill level`} value={participant.skill_level ?? "unrated"} disabled={busy} onChange={(event) => { if (event.target.value !== "unrated") void perform(() => eventsApi.setSkill(eventId, participant.player_id, event.target.value), "Event skill level updated."); }} className="ml-2 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-xs capitalize text-slate-700"><option value="unrated" disabled={participant.skill_level !== null}>Unrated</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="pro">Pro</option></select>}</div>
                {participant.checked_in && participant.status !== "playing" && <button type="button" disabled={busy} onClick={() => void perform(() => eventsApi.checkOut(eventId, participant.player_id), "Player checked out; results are preserved.")} className="rounded-lg p-1.5 text-rose-800 hover:bg-rose-100 hover:text-rose-950 disabled:opacity-40" title="Check player out"><UserRoundX className="h-4 w-4" /></button>}
              </div>
            ))}
            {activePlayers.filter((player) => player.checked_in || player.checked_out_at).length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500">No players have checked into this event yet.</p>}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Playing · {games.length}</span>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-amber-900"><input type="checkbox" checked={continueWithScore} onChange={(event) => setContinueWithScore(event.target.checked)} />Admin override: continue scored games</label>
          </div>
          <div className="divide-y divide-slate-100">
            {games.map((game) => <div key={game.id} className="space-y-2 px-3 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">{game.court_name} · {game.team_a_score}–{game.team_b_score}</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Cancel this game? No score will count, and checked-in players will return to the queue.")) {
                      void perform(() => gamesApi.cancel(game.id), "Game cancelled; checked-in players returned to the queue.");
                    }
                  }}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-40"
                >
                  Cancel game
                </button>
              </div>
              {game.players.map((gamePlayer) => <div key={gamePlayer.id} className="flex flex-wrap items-center gap-2 text-xs">
                <span className="min-w-28 flex-1 font-medium text-slate-800">{gamePlayer.player.name}</span>
                <select id={`sub-${game.id}-${gamePlayer.player_id}`} defaultValue="" className="min-h-8 rounded-md border border-slate-300 bg-white px-2 text-slate-800">
                  <option value="">Replacement</option>{waitingForReplacement.map((entry) => <option key={entry.id} value={entry.id}>{entry.player?.name}</option>)}
                </select>
                <button type="button" disabled={busy || waitingForReplacement.length === 0} onClick={() => {
                  const select = document.getElementById(`sub-${game.id}-${gamePlayer.player_id}`) as HTMLSelectElement | null;
                  if (!select?.value) return;
                  const scored = game.team_a_score > 0 || game.team_b_score > 0;
                  const action = continueWithScore ? "continue with the players who finish" : scored ? "cancel this game and restart with the new lineup" : "replace the player before scoring";
                  if (!window.confirm(`This will ${action}. Continue?`)) return;
                  void perform(() => gamesApi.substitute(game.id, gamePlayer.player_id, Number(select.value), continueWithScore), "Substitution logged.");
                }} className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40"><ArrowRightLeft className="h-3.5 w-3.5" />Replace</button>
              </div>)}
            </div>)}
            {games.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500">No active games need player changes.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
