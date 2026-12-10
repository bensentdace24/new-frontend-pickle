import type {
  AnalyticsData,
  Court,
  Game,
  GamePlayer,
  Matchup,
  MatchupPlayer,
  Player,
  PossibleMatch,
  QueueEntry,
  SkillLevel,
} from "@/types/pickleball";

type Row = Record<string, unknown>;

function row(value: unknown): Row {
  return value && typeof value === "object" ? (value as Row) : {};
}

function rows(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function skillLevel(value: unknown): SkillLevel {
  return value === "beginner" || value === "advanced" || value === "pro"
    ? value
    : "intermediate";
}

export function normalizePlayer(value: unknown, ranking?: Row): Player {
  const player = row(value);
  const id = number(player.id ?? player.player_id);
  return {
    id,
    name: String(player.name ?? "Unknown player"),
    phone: typeof player.phone === "string" ? player.phone : null,
    skill_level: skillLevel(player.skill_level),
    qr_token: String(player.qr_token ?? ""),
    wins: number(player.wins ?? ranking?.wins),
    losses: number(player.losses ?? ranking?.losses),
    draws: number(player.draws ?? ranking?.draws),
    rank: ranking?.rank === undefined ? undefined : number(ranking.rank),
    point_diff: ranking?.point_diff === undefined ? undefined : number(ranking.point_diff),
    total_points: ranking?.total_points === undefined ? undefined : number(ranking.total_points),
    win_rate: ranking?.win_rate === undefined ? undefined : number(ranking.win_rate),
    avg_seconds: ranking?.avg_seconds === undefined || ranking.avg_seconds === null
      ? null
      : number(ranking.avg_seconds),
    active_status: typeof player.active_status === "string" ? player.active_status : null,
    created_at: typeof player.created_at === "string" ? player.created_at : undefined,
  };
}

function normalizePossibleMatch(value: unknown): PossibleMatch {
  const player = row(value);
  return {
    id: number(player.id ?? player.player_id),
    name: String(player.name ?? "Unknown player"),
    phone: typeof player.phone === "string" ? player.phone : null,
    wins: number(player.wins),
    losses: number(player.losses),
    draws: number(player.draws),
    skill_level: skillLevel(player.skill_level),
    active_status: typeof player.active_status === "string" ? player.active_status : null,
  };
}

export function normalizeQueueEntry(value: unknown, rankingById: Map<number, Row> = new Map()): QueueEntry {
  const entry = row(value);
  const playerRow = row(entry.player);
  const playerId = number(playerRow.id ?? entry.player_id);
  const status = String(entry.status ?? "waiting");

  return {
    id: number(entry.id),
    queue_number: number(entry.queue_number),
    player_id: playerId,
    event_id: entry.event_id === null || entry.event_id === undefined ? null : number(entry.event_id),
    match_type: entry.match_type === "singles" || entry.match_type === "doubles" ? entry.match_type : "any",
    status: status as QueueEntry["status"],
    joined_at: String(entry.joined_at ?? ""),
    player: entry.player ? normalizePlayer(playerRow, rankingById.get(playerId)) : undefined,
    possible_matches: rows(entry.possible_matches).map(normalizePossibleMatch),
  };
}

export function normalizeGame(value: unknown, rankingById: Map<number, Row> = new Map()): Game {
  const game = row(value);
  const court = row(game.court);
  const sideA = rows(row(game.team_a).players);
  const sideB = rows(row(game.team_b).players);
  const sideAIds = new Set(sideA.map((player) => number(row(player).id)));
  const sideBIds = new Set(sideB.map((player) => number(row(player).id)));
  const gamePlayers = rows(game.players).map((item, index): GamePlayer => {
    const player = row(item);
    const id = number(player.id ?? player.player_id);
    const side = player.side === 0 || sideAIds.has(id) ? 0 : 1;
    return {
      id: number(player.game_player_id ?? player.id, index + 1),
      player_id: id,
      queue_entry_id: typeof player.queue_entry_id === "number" ? player.queue_entry_id : null,
      side,
      player: normalizePlayer(player, rankingById.get(id)),
    };
  });

  return {
    id: number(game.id),
    court_id: number(court.id ?? game.court_id),
    event_id: number(game.event_id),
    target_score: number(game.target_score, 11),
    win_by_2: game.win_by_2 === true,
    court_name: typeof court.name === "string" ? court.name : undefined,
    status: game.status === "playing" ? "playing" : "finished",
    duration_minutes: game.duration_minutes === null ? null : number(game.duration_minutes),
    team_a_score: number(row(game.team_a).points),
    team_b_score: number(row(game.team_b).points),
    started_at: String(game.started_at ?? ""),
    finished_at: typeof game.completed_at === "string" ? game.completed_at : null,
    players: gamePlayers.map((player) => ({
      ...player,
      side: sideBIds.has(player.player_id) && !sideAIds.has(player.player_id) ? 1 : player.side,
    })),
  };
}

export function normalizeCourt(value: unknown, rankingById: Map<number, Row> = new Map()): Court {
  const court = row(value);
  return {
    id: number(court.id),
    name: String(court.name ?? "Court"),
    status: court.status === "playing" || court.status === "maintenance" ? court.status : "available",
    active_game: court.active_game ? normalizeGame(court.active_game, rankingById) : null,
  };
}

export function normalizeMatchup(value: unknown, rankingById: Map<number, Row> = new Map()): Matchup {
  const matchup = row(value);
  const teamA = rows(matchup.team_a).map((player, index): MatchupPlayer => {
    const normalized = normalizePlayer(player, rankingById.get(number(row(player).id)));
    return { id: index + 1, player_id: normalized.id, queue_entry_id: null, side: 0, player: normalized };
  });
  const teamB = rows(matchup.team_b).map((player, index): MatchupPlayer => {
    const normalized = normalizePlayer(player, rankingById.get(number(row(player).id)));
    return { id: teamA.length + index + 1, player_id: normalized.id, queue_entry_id: null, side: 1, player: normalized };
  });

  return {
    id: number(matchup.id),
    status: matchup.status === "waiting" ? "waiting" : matchup.status === "cancelled" ? "cancelled" : "started",
    duration_minutes: matchup.duration_minutes === null ? null : number(matchup.duration_minutes),
    created_at: String(matchup.created_at ?? ""),
    players: [...teamA, ...teamB],
  };
}

export function createDashboardSnapshot(
  dashboardValue: unknown,
  completedGamesValue: unknown,
  rankingsValue: unknown,
  analyticsValue: unknown,
): {
  courts: Court[];
  queue: QueueEntry[];
  pending: QueueEntry[];
  activeGames: Game[];
  finishedGames: Game[];
  upNext: Matchup[];
  players: Player[];
  analytics: AnalyticsData;
} {
  const dashboard = row(dashboardValue);
  const rankingRows = rows(rankingsValue).map(row);
  const rankingById = new Map<number, Row>(rankingRows.map((item) => [number(item.player_id), item] as const));
  const players = rows(dashboard.players).map((player) => normalizePlayer(player, rankingById.get(number(row(player).id))));
  const activeEntries = rows(dashboard.queue).map((entry) => normalizeQueueEntry(entry, rankingById));
  const pending = rows(dashboard.pending).map((entry) => normalizeQueueEntry(entry, rankingById));
  const completedGames = rows(completedGamesValue).map((game) => normalizeGame(game, rankingById));
  const activeGames = rows(dashboard.games).map((game) => normalizeGame(game, rankingById));
  const courts = rows(dashboard.courts).map((court) => normalizeCourt(court, rankingById));
  const upNext = rows(dashboard.matchups).map((matchup) => normalizeMatchup(matchup, rankingById));
  const activeGamesById = new Map(activeGames.map((game) => [game.id, game] as const));
  for (const court of courts) {
    if (court.active_game) {
      court.active_game = activeGamesById.get(court.active_game.id) ?? court.active_game;
    }
  }
  const activeStatusByPlayerId = new Map<number, string>();
  for (const entry of pending) {
    activeStatusByPlayerId.set(entry.player_id, "pending");
  }
  for (const entry of activeEntries) {
    activeStatusByPlayerId.set(entry.player_id, entry.status);
  }
  for (const game of activeGames) {
    for (const player of game.players) {
      activeStatusByPlayerId.set(player.player_id, "playing");
    }
  }
  for (const matchup of upNext) {
    for (const player of matchup.players) {
      if (!activeStatusByPlayerId.has(player.player_id)) {
        activeStatusByPlayerId.set(player.player_id, "matched");
      }
    }
  }
  for (const player of players) {
    player.active_status = activeStatusByPlayerId.get(player.id) ?? null;
  }
  players.sort((first, second) => {
    const firstRank = number(rankingById.get(first.id)?.rank, Number.MAX_SAFE_INTEGER);
    const secondRank = number(rankingById.get(second.id)?.rank, Number.MAX_SAFE_INTEGER);
    return firstRank - secondRank || first.name.localeCompare(second.name);
  });
  const analyticsSource = row(analyticsValue);
  const timeSource = row(analyticsSource.time);
  const scoreSource = row(analyticsSource.scores);
  const nullableNumber = (value: unknown): number | null =>
    value === null || value === undefined ? null : number(value);
  const skillBreakdown: AnalyticsData["skill_breakdown"] = {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
    pro: 0,
  };
  for (const player of players) {
    if (player.skill_level) {
      skillBreakdown[player.skill_level] += 1;
    }
  }

  const waitingMinutes = activeEntries.map((entry) => Math.max(0, (Date.now() - Date.parse(entry.joined_at)) / 60_000)).filter(Number.isFinite);
  const scoreTotals = completedGames.reduce((total, game) => total + game.team_a_score + game.team_b_score, 0);

  return {
    courts,
    queue: activeEntries,
    pending,
    activeGames,
    finishedGames: completedGames,
    upNext,
    players,
    analytics: {
      total_players: players.length,
      completed_games: number(analyticsSource.total_games ?? dashboard.completed_games),
      active_games: activeGames.length,
      waiting_count: activeEntries.length,
      pending_count: pending.length,
      court_utilization_pct: courts.some((court) => court.status !== "maintenance")
        ? Math.round((activeGames.length / courts.filter((court) => court.status !== "maintenance").length) * 100)
        : 0,
      avg_wait_minutes: waitingMinutes.length ? Math.round(waitingMinutes.reduce((sum, minutes) => sum + minutes, 0) / waitingMinutes.length) : 0,
      skill_breakdown: skillBreakdown,
      recent_points_scored: scoreTotals,
      singles_games: number(analyticsSource.singles_games),
      doubles_games: number(analyticsSource.doubles_games),
      time: {
        counted_games: number(timeSource.counted_games),
        avg_seconds: nullableNumber(timeSource.avg_seconds),
        fastest_seconds: nullableNumber(timeSource.fastest_seconds),
        longest_seconds: nullableNumber(timeSource.longest_seconds),
      },
      scores: {
        close: number(scoreSource.close),
        moderate: number(scoreSource.moderate),
        lopsided: number(scoreSource.lopsided),
        avg_winning: nullableNumber(scoreSource.avg_winning),
        avg_losing: nullableNumber(scoreSource.avg_losing),
      },
    },
  };
}
