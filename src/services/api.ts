import type {
  AnalyticsData,
  EventGame,
  EventPlayState,
  EventSuggestion,
  EventStanding,
  EventTiebreaker,
  PickleballEvent,
  Court,
  Game,
  JoinQueuePayload,
  Matchup,
  Player,
  PlayerQueueStatus,
  PlayerRegistrationResult,
  PlayerSelfRegistration,
  QueueEntry,
} from "@/types/pickleball";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && url !== "/api/auth/logout") {
      window.location.assign("/");
    }
    throw new Error(data?.error || data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface DashboardSnapshot {
  courts: Court[];
  queue: QueueEntry[];
  pending: QueueEntry[];
  activeGames: Game[];
  finishedGames: Game[];
  upNext: Matchup[];
  players: Player[];
  analytics: AnalyticsData;
}

export interface StaffUser {
  id: number;
  name: string;
  email: string;
}

export const authApi = {
  logout: () =>
    request<{ ok: boolean }>("/api/auth/logout", {
      method: "POST",
    }),
};

export const dashboardApi = {
  snapshot: (includeDetails = false, eventId?: number | null) => {
    const params = new URLSearchParams();
    if (includeDetails) params.set("details", "1");
    if (eventId) params.set("event_id", String(eventId));
    return request<DashboardSnapshot>(`/api/dashboard${params.size ? `?${params}` : ""}`);
  },
};

export const playerApi = {
  selfRegister: (payload: PlayerSelfRegistration) =>
    request<PlayerRegistrationResult>("/api/player/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  status: (token: string) =>
    request<PlayerQueueStatus>(`/api/player/status/${encodeURIComponent(token)}`, {
      cache: "no-store",
    }),
};

export const courtsApi = {
  list: () => request<Court[]>("/api/courts"),
  create: (name: string) =>
    request<Court>("/api/courts", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  setStatus: (courtId: number, status: "available" | "maintenance") =>
    request<Court>(`/api/courts/${courtId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

export const queueApi = {
  list: () => request<QueueEntry[]>("/api/queue?status=waiting"),
  pending: () => request<QueueEntry[]>("/api/queue?status=pending"),
  join: (payload: JoinQueuePayload) =>
    request<QueueEntry>("/api/queue", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  approve: (id: number, event_id?: number | null) =>
    request<{ ok: boolean }>(`/api/queue/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "approve", event_id }),
    }),
  reject: (id: number) =>
    request<{ ok: boolean }>(`/api/queue/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "reject" }),
    }),
  cancel: (id: number) =>
    request<{ ok: boolean }>(`/api/queue/${id}`, {
      method: "DELETE",
    }),
  linkPlayer: (id: number, player_id: number) =>
    request<{ ok: boolean }>(`/api/queue/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "link", player_id }),
    }),
};

export const gamesApi = {
  list: (status?: "playing" | "finished") =>
    request<Game[]>(status ? `/api/games?status=${status}` : "/api/games"),
  assign: (payload: {
    court_id: number;
    event_id: number;
    assignments: { queue_id: number; side: 0 | 1 }[];
  }) =>
    request<{ id: number; ok: boolean }>("/api/games", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateScore: (id: number, side: 0 | 1, change: -1 | 1) =>
    request<{ ok: boolean; team_a_score: number; team_b_score: number }>(
      `/api/games/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ action: "score", side, change }),
      },
    ),
  finish: (
    id: number,
    team_a_score: number,
    team_b_score: number,
    requeue_player_ids: number[],
  ) =>
    request<{ ok: boolean }>(`/api/games/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        action: "finish",
        team_a_score,
        team_b_score,
        requeue_player_ids,
      }),
    }),
  substitute: (gameId: number, outgoing_player_id: number, incoming_queue_id: number, continue_if_started: boolean, reason?: string) =>
    request<Game>(`/api/games/${gameId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "substitute", outgoing_player_id, incoming_queue_id, continue_if_started, reason }),
    }),
  cancel: (id: number) =>
    request<Game>(`/api/games/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "cancel" }),
    }),
};

export const matchupsApi = {
  list: () => request<Matchup[]>("/api/matchups"),
  form: (
    assignments: { queue_id: number; side: 0 | 1 }[],
  ) =>
    request<{ id: number; ok: boolean }>("/api/matchups", {
      method: "POST",
      body: JSON.stringify({ assignments }),
    }),
  smartForm: (match_size: 2 | 4, event_id: number) =>
    request<{ id: number; ok: boolean }>("/api/matchups", {
      method: "POST",
      body: JSON.stringify({ mode: "smart", match_size, event_id }),
    }),
  start: (id: number, event_id: number, court_id?: number) =>
    request<{ ok: boolean; game_id: number; court_name: string }>(
      `/api/matchups/${id}`,
      {
        method: "POST",
        body: JSON.stringify({ action: "start", event_id, court_id }),
      },
    ),
  cancel: (id: number) =>
    request<{ ok: boolean }>(`/api/matchups/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "cancel" }),
    }),
};

export const eventsApi = {
  list: () => request<PickleballEvent[]>("/api/events"),
  create: (payload: {
    name: string;
    starts_at: string;
    ends_at: string;
    target_score: number;
    win_by_2: boolean;
    court_count: number;
    use_skill_levels: boolean;
    tiebreaker_order: EventTiebreaker[];
  }) => request<PickleballEvent>("/api/events", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  update: (id: number, payload: Partial<PickleballEvent>) => request<PickleballEvent>(`/api/events/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  }),
  activate: (id: number) => request<PickleballEvent>(`/api/events/${id}`, {
    method: "POST",
    body: JSON.stringify({ action: "activate" }),
  }),
  close: (id: number, cancel_unfinished_games: boolean) =>
    request<PickleballEvent>(`/api/events/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "close", cancel_unfinished_games }),
    }),
  cancel: (id: number) => request<PickleballEvent>(`/api/events/${id}`, {
    method: "POST",
    body: JSON.stringify({ action: "cancel" }),
  }),
  clearQueue: (id: number) => request<{ removed: number }>(`/api/events/${id}`, {
    method: "POST",
    body: JSON.stringify({ action: "clear-queue" }),
  }),
  standings: (id: number, skillLevel: string) =>
    request<{ event: PickleballEvent; standings: EventStanding[] }>(
      `/api/events/${id}/standings${skillLevel === "all" ? "" : `?skill_level=${encodeURIComponent(skillLevel)}`}`,
    ),
  games: (id: number, filters: { court_id?: number; player_id?: number } = {}) => {
    const query = new URLSearchParams();
    if (filters.court_id) query.set("court_id", String(filters.court_id));
    if (filters.player_id) query.set("player_id", String(filters.player_id));
    const suffix = query.size ? `?${query.toString()}` : "";
    return request<EventGame[]>(`/api/events/${id}/games${suffix}`);
  },
  playState: (id: number) => request<EventPlayState>(`/api/events/${id}/play-state`),
  suggestion: (id: number) => request<EventSuggestion[]>(`/api/events/${id}/suggestion`),
  checkIn: (eventId: number, playerId: number, match_type: "singles" | "doubles" | "any" = "doubles", skill_level?: string) =>
    request<QueueEntry>(`/api/events/${eventId}`, {
      method: "POST",
      body: JSON.stringify({ action: "check-in", player_id: playerId, match_type, skill_level }),
    }),
  quickCheckIn: (eventId: number, payload: { name: string; skill_level?: string; confirm_duplicate?: boolean; match_type?: "singles" | "doubles" | "any" }) =>
    request<{ requires_confirmation?: boolean; possible_duplicates?: { id: number; name: string }[]; queue?: QueueEntry; player?: Player }>(`/api/events/${eventId}`, {
      method: "POST",
      body: JSON.stringify({ action: "quick-check-in", ...payload }),
    }),
  setSkill: (eventId: number, playerId: number, skill_level: string) =>
    request<unknown>(`/api/events/${eventId}`, {
      method: "POST",
      body: JSON.stringify({ action: "set-skill", player_id: playerId, skill_level }),
    }),
  startGames: (eventId: number) =>
    request<{ games: Game[]; waiting_players: number; vacant_courts: number }>(`/api/events/${eventId}`, {
      method: "POST",
      body: JSON.stringify({ action: "start-games" }),
    }),
  checkOut: (eventId: number, playerId: number) =>
    request<{ ok: boolean }>(`/api/events/${eventId}`, { method: "POST", body: JSON.stringify({ action: "check-out", player_id: playerId }) }),
  correctGame: (eventId: number, gameId: number, payload: { team_a_score: number; team_b_score: number; team_a_player_ids: number[]; team_b_player_ids: number[]; reason: string }) =>
    request<EventGame>(`/api/events/${eventId}/games/${gameId}/corrections`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
