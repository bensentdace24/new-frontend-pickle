export type SkillLevel = "beginner" | "intermediate" | "advanced" | "pro";
export type MatchType = "singles" | "doubles" | "any";
export type CourtStatus = "available" | "playing" | "maintenance";
export type RallyMode = "balanced" | "dink" | "drive";
export type EventStatus = "upcoming" | "active" | "closed" | "cancelled";
export type EventTiebreaker = "win_percentage" | "average_point_gap" | "average_points_allowed";

export interface PickleballEvent {
  id: number;
  name: string;
  starts_on: string;
  ends_on: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  target_score: number;
  win_by_2: boolean;
  court_count: number;
  current_round: number;
  use_skill_levels: boolean;
  games_count?: number;
  tiebreaker_order: EventTiebreaker[];
}

export interface EventStanding {
  rank: number;
  player_id: number;
  name: string;
  skill_level: SkillLevel | null;
  wins: number;
  losses: number;
  draws: number;
  games_played: number;
  win_percentage: number;
  average_point_gap: number;
  average_points_allowed: number;
  average_seconds: number | null;
  award_eligible: boolean;
}

export interface EventPlayPlayer {
  player_id: number;
  name: string;
  skill_level: SkillLevel | null;
  checked_in: boolean;
  checked_in_at: string | null;
  checked_out_at: string | null;
  games_played: number;
  catching_up: boolean;
  status: "checked_out" | "playing" | "waiting" | "idle";
  queue_id: number | null;
}

export interface EventPlayState {
  event: PickleballEvent;
  round: {
    number: number;
    completed: number;
    total: number;
  };
  players: EventPlayPlayer[];
  estimate: {
    players_needing_games: number;
    estimated_minutes: number | null;
    fits_before_end: boolean | null;
    warning: string | null;
  };
  close_preview: {
    last_fully_completed_round: number;
    fewer_games: { name: string | null; games_played: number }[];
    more_games: { name: string | null; games_played: number }[];
  };
}

export interface EventSuggestion {
  queue_id: number;
  player_id: number;
  name: string;
  skill_level: SkillLevel;
  side: 0 | 1;
  completed_games: number;
}

export interface EventGame {
  id: number;
  game_number: number;
  status: "completed" | "cancelled";
  court_id: number;
  court: { id: number; name: string };
  started_at: string | null;
  completed_at: string | null;
  ended_at: string | null;
  team_a: { points: number | null; result: string | null; players: { id: number; name: string }[] };
  team_b: { points: number | null; result: string | null; players: { id: number; name: string }[] };
  corrections?: { admin: string | null; at: string; reason: string; old_scores: { team_a_score: number; team_b_score: number }; new_scores: { team_a_score: number; team_b_score: number }; old_players: { team_a: number[]; team_b: number[] } | null; new_players: { team_a: number[]; team_b: number[] } | null }[];
}

export interface Player {
  id: number;
  name: string;
  phone?: string | null;
  skill_level: SkillLevel | null;
  qr_token: string;
  wins: number;
  losses: number;
  draws: number;
  rank?: number;
  point_diff?: number;
  average_point_gap?: number;
  average_points_allowed?: number;
  games_played?: number;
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
  event_id?: number | null;
  match_type: MatchType;
  status:
    | "pending"
    | "waiting"
    | "called"
    | "matched"
    | "playing"
    | "completed"
    | "cancelled"
    | "rejected"
    | "checked_out";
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
  event_id?: number;
  target_score?: number;
  win_by_2?: boolean;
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
  event_id?: number;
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
  event_history?: { event_name: string | null; games: EventGame[] } | null;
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
