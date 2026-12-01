import type {
  AnalyticsData,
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
  snapshot: (includeDetails = false) =>
    request<DashboardSnapshot>(`/api/dashboard${includeDetails ? "?details=1" : ""}`),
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
  approve: (id: number) =>
    request<{ ok: boolean }>(`/api/queue/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "approve" }),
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
  smartForm: (match_size: 2 | 4) =>
    request<{ id: number; ok: boolean }>("/api/matchups", {
      method: "POST",
      body: JSON.stringify({ mode: "smart", match_size }),
    }),
  start: (id: number, court_id?: number) =>
    request<{ ok: boolean; game_id: number; court_name: string }>(
      `/api/matchups/${id}`,
      {
        method: "POST",
        body: JSON.stringify({ action: "start", court_id }),
      },
    ),
  cancel: (id: number) =>
    request<{ ok: boolean }>(`/api/matchups/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "cancel" }),
    }),
};
