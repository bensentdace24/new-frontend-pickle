export type SkillLevel = "beginner" | "intermediate" | "advanced" | "pro";
export type MatchType = "singles" | "doubles" | "any";
export type CourtStatus = "available" | "playing" | "maintenance";
export type RallyMode = "balanced" | "dink" | "drive";

export interface Player {
  id: number;
  name: string;
  phone?: string | null;
  skill_level: SkillLevel;
  qr_token: string;
  wins: number;
  losses: number;
  draws: number;
  rank?: number;
  point_diff?: number;
  total_points?: number;
  win_rate?: number;
  avg_seconds?: number | null;
  active_status?: string | null;
  created_at?: string;
}

export interface PossibleMatch {
  id: number;
  name: string;
  phone?: string | null;
  wins: number;
  losses: number;
  draws: number;
  skill_level: SkillLevel;
  active_status?: string | null;
}

export interface QueueEntry {
  id: number;
  queue_number: number;
  player_id: number;
  match_type: MatchType;
  status:
    | "pending"
    | "waiting"
    | "matched"
    | "playing"
    | "completed"
    | "cancelled"
    | "rejected";
  joined_at: string;
  player?: Player;
  possible_matches?: PossibleMatch[];
}

export interface GamePlayer {
  id: number;
  player_id: number;
  queue_entry_id?: number | null;
  side: 0 | 1;
  player: Player;
}

export interface Game {
  id: number;
  court_id: number;
  court_name?: string;
  status: "playing" | "finished";
  duration_minutes: number | null;
  team_a_score: number;
  team_b_score: number;
  started_at: string;
  finished_at?: string | null;
  players: GamePlayer[];
}

export interface Court {
  id: number;
  name: string;
  status: CourtStatus;
  rally_mode?: RallyMode;
  active_game?: Game | null;
}

export interface MatchupPlayer {
  id: number;
  queue_entry_id?: number | null;
  player_id: number;
  side: 0 | 1;
  player: Player;
  queue_number?: number;
}

export interface Matchup {
  id: number;
  status: "waiting" | "started" | "cancelled";
  duration_minutes: number | null;
  created_at: string;
  players: MatchupPlayer[];
}

export interface JoinQueuePayload {
  player_id?: number;
  name?: string;
  phone?: string;
  skill_level?: SkillLevel;
  match_type: MatchType;
  auto_approve?: boolean;
}

export interface PlayerSelfRegistration {
  name: string;
  phone?: string;
  skill_level: Exclude<SkillLevel, "pro">;
  match_type: MatchType;
}

export interface PlayerRegistrationResult {
  id: number;
  queue_number: number | null;
  status: "pending";
  player: {
    id: number;
    name: string;
    qr_token: string;
  };
}

export interface PlayerQueueStatus {
  player: {
    id: number;
    name: string;
    skill_level: SkillLevel;
  };
  queue: {
    id: number;
    queue_number: number | null;
    status: "pending" | "waiting" | "called" | "playing" | "completed" | "cancelled";
    position: number | null;
    estimated_minutes: number | null;
    match_type: MatchType;
    game?: {
      court?: { name?: string } | null;
    } | null;
  } | null;
  matchup: {
    position?: number | null;
    estimated_minutes?: number | null;
  } | null;
  active_courts: {
    id: number;
    name: string;
    active_game: {
      id: number;
      status: "playing";
      team_a: { players: { id: number; name: string; skill_level: SkillLevel }[] };
      team_b: { players: { id: number; name: string; skill_level: SkillLevel }[] };
    };
  }[];
}

export interface AnalyticsData {
  total_players: number;
  completed_games: number;
  active_games: number;
  waiting_count: number;
  pending_count: number;
  court_utilization_pct: number;
  avg_wait_minutes: number;
  skill_breakdown: Record<SkillLevel, number>;
  recent_points_scored: number;
  singles_games?: number;
  doubles_games?: number;
  time?: {
    counted_games: number;
    avg_seconds: number | null;
    fastest_seconds: number | null;
    longest_seconds: number | null;
  };
  scores?: {
    close: number;
    moderate: number;
    lopsided: number;
    avg_winning: number | null;
    avg_losing: number | null;
  };
}
