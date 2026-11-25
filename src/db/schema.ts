import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  skillLevel: text("skill_level").notNull().default("intermediate"), // 'beginner' | 'intermediate' | 'advanced' | 'pro'
  qrToken: text("qr_token").notNull(),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const courts = pgTable("courts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").notNull().default("available"), // 'available' | 'playing' | 'maintenance'
  rallyMode: text("rally_mode").notNull().default("balanced"), // 'balanced' | 'dink' | 'drive'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const queueEntries = pgTable("queue_entries", {
  id: serial("id").primaryKey(),
  queueNumber: integer("queue_number").notNull(),
  playerId: integer("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  matchType: text("match_type").notNull().default("any"), // 'singles' | 'doubles' | 'any'
  status: text("status").notNull().default("waiting"), // 'pending' | 'waiting' | 'matched' | 'playing' | 'completed' | 'cancelled' | 'rejected'
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  courtId: integer("court_id")
    .notNull()
    .references(() => courts.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("playing"), // 'playing' | 'finished'
  durationMinutes: integer("duration_minutes").default(20),
  teamAScore: integer("team_a_score").notNull().default(0),
  teamBScore: integer("team_b_score").notNull().default(0),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
});

export const gamePlayers = pgTable("game_players", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  playerId: integer("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  queueEntryId: integer("queue_entry_id").references(() => queueEntries.id),
  side: integer("side").notNull(), // 0 = Team A, 1 = Team B
});

export const matchups = pgTable("matchups", {
  id: serial("id").primaryKey(),
  status: text("status").notNull().default("waiting"), // 'waiting' | 'started' | 'cancelled'
  durationMinutes: integer("duration_minutes").default(20),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const matchupPlayers = pgTable("matchup_players", {
  id: serial("id").primaryKey(),
  matchupId: integer("matchup_id")
    .notNull()
    .references(() => matchups.id, { onDelete: "cascade" }),
  queueEntryId: integer("queue_entry_id")
    .notNull()
    .references(() => queueEntries.id, { onDelete: "cascade" }),
  playerId: integer("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  side: integer("side").notNull(), // 0 = Team A, 1 = Team B
});
