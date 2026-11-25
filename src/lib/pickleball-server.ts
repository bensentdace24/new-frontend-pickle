import { db, pool } from "@/db";
import {
  courts,
  gamePlayers,
  games,
  matchupPlayers,
  matchups,
  players,
  queueEntries,
} from "@/db/schema";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import type {
  AnalyticsData,
  Court,
  CourtStatus,
  Game,
  JoinQueuePayload,
  MatchType,
  Matchup,
  Player,
  PossibleMatch,
  QueueEntry,
  RallyMode,
  SkillLevel,
} from "@/types/pickleball";

let initPromise: Promise<void> | null = null;

function makeQrToken(name: string): string {
  const clean = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PB-${clean || "PLAYER"}-${rand}`;
}

export async function ensureDbReady(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS players (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT,
          skill_level TEXT NOT NULL DEFAULT 'intermediate',
          qr_token TEXT NOT NULL,
          wins INTEGER NOT NULL DEFAULT 0,
          losses INTEGER NOT NULL DEFAULT 0,
          draws INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS courts (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'available',
          rally_mode TEXT NOT NULL DEFAULT 'balanced',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS queue_entries (
          id SERIAL PRIMARY KEY,
          queue_number INTEGER NOT NULL,
          player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          match_type TEXT NOT NULL DEFAULT 'any',
          status TEXT NOT NULL DEFAULT 'waiting',
          joined_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS games (
          id SERIAL PRIMARY KEY,
          court_id INTEGER NOT NULL REFERENCES courts(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'playing',
          duration_minutes INTEGER DEFAULT 20,
          team_a_score INTEGER NOT NULL DEFAULT 0,
          team_b_score INTEGER NOT NULL DEFAULT 0,
          started_at TIMESTAMP NOT NULL DEFAULT NOW(),
          finished_at TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS game_players (
          id SERIAL PRIMARY KEY,
          game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
          player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          queue_entry_id INTEGER REFERENCES queue_entries(id),
          side INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS matchups (
          id SERIAL PRIMARY KEY,
          status TEXT NOT NULL DEFAULT 'waiting',
          duration_minutes INTEGER DEFAULT 20,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS matchup_players (
          id SERIAL PRIMARY KEY,
          matchup_id INTEGER NOT NULL REFERENCES matchups(id) ON DELETE CASCADE,
          queue_entry_id INTEGER NOT NULL REFERENCES queue_entries(id) ON DELETE CASCADE,
          player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          side INTEGER NOT NULL
        );
      `);

      const existingCourts = await db.select().from(courts).limit(1);
      if (existingCourts.length === 0) {
        await seedInitialData();
      }
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

async function seedInitialData() {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000);

  // 1. Insert realistic club players
  const insertedPlayers = await db
    .insert(players)
    .values([
      // Court 1 Active Doubles (0..3)
      { name: "Liam Vance", phone: "555-0101", skillLevel: "pro", qrToken: makeQrToken("Liam"), wins: 24, losses: 5, draws: 1 },
      { name: "Maya Lin", phone: "555-0102", skillLevel: "advanced", qrToken: makeQrToken("Maya"), wins: 19, losses: 7, draws: 0 },
      { name: "Noah Brooks", phone: "555-0103", skillLevel: "pro", qrToken: makeQrToken("Noah"), wins: 22, losses: 6, draws: 1 },
      { name: "Chloe Park", phone: "555-0104", skillLevel: "advanced", qrToken: makeQrToken("Chloe"), wins: 17, losses: 8, draws: 2 },

      // Court 2 Active Doubles Kitchen Dink (4..7)
      { name: "Ethan Cole", phone: "555-0105", skillLevel: "advanced", qrToken: makeQrToken("Ethan"), wins: 15, losses: 6, draws: 0 },
      { name: "Sofia Reyes", phone: "555-0106", skillLevel: "intermediate", qrToken: makeQrToken("Sofia"), wins: 12, losses: 9, draws: 1 },
      { name: "Lucas Grant", phone: "555-0107", skillLevel: "advanced", qrToken: makeQrToken("Lucas"), wins: 16, losses: 7, draws: 1 },
      { name: "Hannah Wu", phone: "555-0108", skillLevel: "intermediate", qrToken: makeQrToken("Hannah"), wins: 13, losses: 8, draws: 0 },

      // Court 3 Active Pro Singles (8..9)
      { name: "Caleb Mercer", phone: "555-0109", skillLevel: "pro", qrToken: makeQrToken("Caleb"), wins: 28, losses: 4, draws: 0 },
      { name: "Julian Sato", phone: "555-0110", skillLevel: "pro", qrToken: makeQrToken("Julian"), wins: 25, losses: 6, draws: 0 },

      // Up-Next Matchup Players (10..13)
      { name: "Daniel Kim", phone: "555-0111", skillLevel: "advanced", qrToken: makeQrToken("Daniel"), wins: 18, losses: 6, draws: 1 },
      { name: "Ava Morales", phone: "555-0112", skillLevel: "intermediate", qrToken: makeQrToken("Ava"), wins: 11, losses: 7, draws: 1 },
      { name: "Owen Harper", phone: "555-0113", skillLevel: "advanced", qrToken: makeQrToken("Owen"), wins: 16, losses: 8, draws: 0 },
      { name: "Zoe Bennett", phone: "555-0114", skillLevel: "intermediate", qrToken: makeQrToken("Zoe"), wins: 10, losses: 8, draws: 2 },

      // Waiting Queue Players (14..19)
      { name: "Mason Reed", phone: "555-0115", skillLevel: "advanced", qrToken: makeQrToken("Mason"), wins: 14, losses: 5, draws: 0 },
      { name: "Isla Chen", phone: "555-0116", skillLevel: "intermediate", qrToken: makeQrToken("Isla"), wins: 9, losses: 6, draws: 1 },
      { name: "Leo Navarro", phone: "555-0117", skillLevel: "pro", qrToken: makeQrToken("Leo"), wins: 21, losses: 5, draws: 0 },
      { name: "Nora Patel", phone: "555-0118", skillLevel: "beginner", qrToken: makeQrToken("Nora"), wins: 5, losses: 7, draws: 0 },
      { name: "Gavin Foster", phone: "555-0119", skillLevel: "intermediate", qrToken: makeQrToken("Gavin"), wins: 11, losses: 9, draws: 0 },
      { name: "Ruby Takahashi", phone: "555-0120", skillLevel: "advanced", qrToken: makeQrToken("Ruby"), wins: 15, losses: 4, draws: 1 },

      // Inactive Returning Club Regular (20) - for duplicate detection demo
      { name: "Marcus Sterling", phone: "555-0188", skillLevel: "advanced", qrToken: makeQrToken("Marcus"), wins: 20, losses: 5, draws: 1 },

      // Pending Walk-In Self-Registrations (21..22)
      { name: "Marcus S.", phone: "555-0188", skillLevel: "intermediate", qrToken: makeQrToken("MarcS"), wins: 0, losses: 0, draws: 0 },
      { name: "Sienna Alvarez", phone: "555-0194", skillLevel: "intermediate", qrToken: makeQrToken("Sienna"), wins: 0, losses: 0, draws: 0 },
    ])
    .returning();

  // 2. Insert 6 Courts covering all states & rally styles
  const insertedCourts = await db
    .insert(courts)
    .values([
      { name: "Center Court 1 · Stadium", status: "playing", rallyMode: "balanced" },
      { name: "Court 2 · North Kitchen", status: "playing", rallyMode: "dink" },
      { name: "Court 3 · Pro Singles", status: "playing", rallyMode: "drive" },
      { name: "Court 4 · East Pavilion", status: "available", rallyMode: "balanced" },
      { name: "Court 5 · South Deck", status: "available", rallyMode: "balanced" },
      { name: "Court 6 · West Annex", status: "maintenance", rallyMode: "balanced" },
    ])
    .returning();

  // 3. Insert Active Games on Courts 1, 2, 3
  const [game1, game2, game3] = await db
    .insert(games)
    .values([
      {
        courtId: insertedCourts[0].id,
        status: "playing",
        durationMinutes: 20,
        teamAScore: 8,
        teamBScore: 6,
        startedAt: minsAgo(9),
      },
      {
        courtId: insertedCourts[1].id,
        status: "playing",
        durationMinutes: 20,
        teamAScore: 10,
        teamBScore: 9,
        startedAt: minsAgo(14),
      },
      {
        courtId: insertedCourts[2].id,
        status: "playing",
        durationMinutes: 15,
        teamAScore: 7,
        teamBScore: 5,
        startedAt: minsAgo(6),
      },
    ])
    .returning();

  await db.insert(gamePlayers).values([
    // Game 1 (Doubles)
    { gameId: game1.id, playerId: insertedPlayers[0].id, side: 0 },
    { gameId: game1.id, playerId: insertedPlayers[1].id, side: 0 },
    { gameId: game1.id, playerId: insertedPlayers[2].id, side: 1 },
    { gameId: game1.id, playerId: insertedPlayers[3].id, side: 1 },
    // Game 2 (Doubles)
    { gameId: game2.id, playerId: insertedPlayers[4].id, side: 0 },
    { gameId: game2.id, playerId: insertedPlayers[5].id, side: 0 },
    { gameId: game2.id, playerId: insertedPlayers[6].id, side: 1 },
    { gameId: game2.id, playerId: insertedPlayers[7].id, side: 1 },
    // Game 3 (Singles)
    { gameId: game3.id, playerId: insertedPlayers[8].id, side: 0 },
    { gameId: game3.id, playerId: insertedPlayers[9].id, side: 1 },
  ]);

  // 4. Insert Historical Finished Games for History & Analytics tabs
  const histGames = await db
    .insert(games)
    .values([
      {
        courtId: insertedCourts[0].id,
        status: "finished",
        durationMinutes: 20,
        teamAScore: 11,
        teamBScore: 7,
        startedAt: minsAgo(95),
        finishedAt: minsAgo(76),
      },
      {
        courtId: insertedCourts[3].id,
        status: "finished",
        durationMinutes: 20,
        teamAScore: 9,
        teamBScore: 11,
        startedAt: minsAgo(70),
        finishedAt: minsAgo(51),
      },
      {
        courtId: insertedCourts[2].id,
        status: "finished",
        durationMinutes: 15,
        teamAScore: 11,
        teamBScore: 4,
        startedAt: minsAgo(48),
        finishedAt: minsAgo(34),
      },
      {
        courtId: insertedCourts[4].id,
        status: "finished",
        durationMinutes: 25,
        teamAScore: 13,
        teamBScore: 11,
        startedAt: minsAgo(42),
        finishedAt: minsAgo(19),
      },
    ])
    .returning();

  await db.insert(gamePlayers).values([
    { gameId: histGames[0].id, playerId: insertedPlayers[0].id, side: 0 },
    { gameId: histGames[0].id, playerId: insertedPlayers[1].id, side: 0 },
    { gameId: histGames[0].id, playerId: insertedPlayers[14].id, side: 1 },
    { gameId: histGames[0].id, playerId: insertedPlayers[15].id, side: 1 },

    { gameId: histGames[1].id, playerId: insertedPlayers[10].id, side: 0 },
    { gameId: histGames[1].id, playerId: insertedPlayers[11].id, side: 0 },
    { gameId: histGames[1].id, playerId: insertedPlayers[16].id, side: 1 },
    { gameId: histGames[1].id, playerId: insertedPlayers[19].id, side: 1 },

    { gameId: histGames[2].id, playerId: insertedPlayers[8].id, side: 0 },
    { gameId: histGames[2].id, playerId: insertedPlayers[20].id, side: 1 },

    { gameId: histGames[3].id, playerId: insertedPlayers[12].id, side: 0 },
    { gameId: histGames[3].id, playerId: insertedPlayers[13].id, side: 0 },
    { gameId: histGames[3].id, playerId: insertedPlayers[17].id, side: 1 },
    { gameId: histGames[3].id, playerId: insertedPlayers[18].id, side: 1 },
  ]);

  // 5. Insert Queue Entries for Up-Next Matchup (#101..#104 -> status 'matched')
  const matchedEntries = await db
    .insert(queueEntries)
    .values([
      { queueNumber: 101, playerId: insertedPlayers[10].id, matchType: "doubles", status: "matched", joinedAt: minsAgo(26) },
      { queueNumber: 102, playerId: insertedPlayers[11].id, matchType: "doubles", status: "matched", joinedAt: minsAgo(24) },
      { queueNumber: 103, playerId: insertedPlayers[12].id, matchType: "doubles", status: "matched", joinedAt: minsAgo(22) },
      { queueNumber: 104, playerId: insertedPlayers[13].id, matchType: "doubles", status: "matched", joinedAt: minsAgo(20) },
    ])
    .returning();

  const [upNextMatch] = await db
    .insert(matchups)
    .values([{ status: "waiting", durationMinutes: 20, createdAt: minsAgo(5) }])
    .returning();

  await db.insert(matchupPlayers).values([
    { matchupId: upNextMatch.id, queueEntryId: matchedEntries[0].id, playerId: insertedPlayers[10].id, side: 0 },
    { matchupId: upNextMatch.id, queueEntryId: matchedEntries[1].id, playerId: insertedPlayers[11].id, side: 0 },
    { matchupId: upNextMatch.id, queueEntryId: matchedEntries[2].id, playerId: insertedPlayers[12].id, side: 1 },
    { matchupId: upNextMatch.id, queueEntryId: matchedEntries[3].id, playerId: insertedPlayers[13].id, side: 1 },
  ]);

  // 6. Insert Active Waiting Queue Entries (#105..#110)
  await db.insert(queueEntries).values([
    { queueNumber: 105, playerId: insertedPlayers[14].id, matchType: "doubles", status: "waiting", joinedAt: minsAgo(16) },
    { queueNumber: 106, playerId: insertedPlayers[15].id, matchType: "any", status: "waiting", joinedAt: minsAgo(13) },
    { queueNumber: 107, playerId: insertedPlayers[16].id, matchType: "singles", status: "waiting", joinedAt: minsAgo(11) },
    { queueNumber: 108, playerId: insertedPlayers[17].id, matchType: "doubles", status: "waiting", joinedAt: minsAgo(8) },
    { queueNumber: 109, playerId: insertedPlayers[18].id, matchType: "any", status: "waiting", joinedAt: minsAgo(5) },
    { queueNumber: 110, playerId: insertedPlayers[19].id, matchType: "doubles", status: "waiting", joinedAt: minsAgo(3) },
  ]);

  // 7. Insert Pending Walk-In Approvals (#111..#112)
  await db.insert(queueEntries).values([
    { queueNumber: 111, playerId: insertedPlayers[21].id, matchType: "doubles", status: "pending", joinedAt: minsAgo(2) },
    { queueNumber: 112, playerId: insertedPlayers[22].id, matchType: "any", status: "pending", joinedAt: minsAgo(1) },
  ]);
}

export function serializePlayer(row: typeof players.$inferSelect, activeStatus?: string | null): Player {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    skill_level: (row.skillLevel as SkillLevel) || "intermediate",
    qr_token: row.qrToken,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    active_status: activeStatus ?? null,
    created_at: row.createdAt.toISOString(),
  };
}

export async function getPlayerActiveStatuses(): Promise<Map<number, string>> {
  const statusMap = new Map<number, string>();

  const activeGames = await db.select().from(games).where(eq(games.status, "playing"));
  if (activeGames.length > 0) {
    const gIds = activeGames.map((g) => g.id);
    const gPlayers = await db
      .select()
      .from(gamePlayers)
      .where(inArray(gamePlayers.gameId, gIds));
    for (const gp of gPlayers) {
      statusMap.set(gp.playerId, "on court");
    }
  }

  const activeEntries = await db
    .select()
    .from(queueEntries)
    .where(inArray(queueEntries.status, ["waiting", "matched", "pending"]));

  for (const qe of activeEntries) {
    if (!statusMap.has(qe.playerId)) {
      statusMap.set(
        qe.playerId,
        qe.status === "matched"
          ? "up next"
          : qe.status === "pending"
            ? "pending approval"
            : "in queue",
      );
    }
  }

  return statusMap;
}

export async function listGamesWithDetails(statusFilter?: "playing" | "finished"): Promise<Game[]> {
  await ensureDbReady();

  const gameRows = statusFilter
    ? await db
        .select()
        .from(games)
        .where(eq(games.status, statusFilter))
        .orderBy(statusFilter === "playing" ? asc(games.startedAt) : desc(games.finishedAt))
    : await db.select().from(games).orderBy(desc(games.startedAt));

  if (gameRows.length === 0) return [];

  const allCourts = await db.select().from(courts);
  const courtMap = new Map(allCourts.map((c) => [c.id, c.name]));

  const gIds = gameRows.map((g) => g.id);
  const gpRows = await db
    .select()
    .from(gamePlayers)
    .where(inArray(gamePlayers.gameId, gIds));

  const pIds = Array.from(new Set(gpRows.map((gp) => gp.playerId)));
  const pRows =
    pIds.length > 0
      ? await db.select().from(players).where(inArray(players.id, pIds))
      : [];
  const playerMap = new Map(pRows.map((p) => [p.id, serializePlayer(p)]));

  return gameRows.map((g) => ({
    id: g.id,
    court_id: g.courtId,
    court_name: courtMap.get(g.courtId) ?? `Court #${g.courtId}`,
    status: g.status as "playing" | "finished",
    duration_minutes: g.durationMinutes,
    team_a_score: g.teamAScore,
    team_b_score: g.teamBScore,
    started_at: g.startedAt.toISOString(),
    finished_at: g.finishedAt ? g.finishedAt.toISOString() : null,
    players: gpRows
      .filter((gp) => gp.gameId === g.id)
      .map((gp) => ({
        id: gp.id,
        player_id: gp.playerId,
        queue_entry_id: gp.queueEntryId,
        side: (gp.side === 0 ? 0 : 1) as 0 | 1,
        player: playerMap.get(gp.playerId) ?? {
          id: gp.playerId,
          name: "Unknown Player",
          skill_level: "intermediate",
          qr_token: "",
          wins: 0,
          losses: 0,
          draws: 0,
        },
      })),
  }));
}

export async function listCourtsWithGames(): Promise<Court[]> {
  await ensureDbReady();

  const courtRows = await db.select().from(courts).orderBy(asc(courts.id));
  const activeGames = await listGamesWithDetails("playing");
  const activeByCourt = new Map(activeGames.map((g) => [g.court_id, g]));

  return courtRows.map((c) => {
    const activeGame = activeByCourt.get(c.id) ?? null;
    const computedStatus: CourtStatus = activeGame
      ? "playing"
      : c.status === "maintenance"
        ? "maintenance"
        : "available";

    return {
      id: c.id,
      name: c.name,
      status: computedStatus,
      rally_mode: (c.rallyMode as RallyMode) || "balanced",
      active_game: activeGame,
    };
  });
}

export async function listQueueEntriesByStatus(
  status: "waiting" | "pending",
): Promise<QueueEntry[]> {
  await ensureDbReady();

  const entries = await db
    .select()
    .from(queueEntries)
    .where(eq(queueEntries.status, status))
    .orderBy(asc(queueEntries.queueNumber));

  if (entries.length === 0) return [];

  const allPlayers = await db.select().from(players);
  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));
  const activeStatuses = status === "pending" ? await getPlayerActiveStatuses() : new Map<number, string>();

  return entries.map((e) => {
    const pRow = playerMap.get(e.playerId);
    let possibleMatches: PossibleMatch[] | undefined;

    if (status === "pending" && pRow) {
      const targetName = pRow.name.trim().toLowerCase();
      const firstToken = targetName.split(/\s+/)[0] ?? "";
      const targetPhone = (pRow.phone ?? "").replace(/\D/g, "");

      possibleMatches = allPlayers
        .filter((candidate) => {
          if (candidate.id === pRow.id) return false;
          // Only match players who have history or arrived earlier
          const candName = candidate.name.trim().toLowerCase();
          const candFirst = candName.split(/\s+/)[0] ?? "";
          const candPhone = (candidate.phone ?? "").replace(/\D/g, "");

          const phoneMatch =
            targetPhone.length >= 4 && candPhone.length >= 4 && targetPhone === candPhone;
          const nameMatch =
            candName === targetName ||
            (firstToken.length >= 3 && candFirst === firstToken);

          return phoneMatch || nameMatch;
        })
        .map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          wins: c.wins,
          losses: c.losses,
          draws: c.draws,
          skill_level: (c.skillLevel as SkillLevel) || "intermediate",
          active_status: activeStatuses.get(c.id) ?? null,
        }));
    }

    return {
      id: e.id,
      queue_number: e.queueNumber,
      player_id: e.playerId,
      match_type: (e.matchType as MatchType) || "any",
      status: e.status as QueueEntry["status"],
      joined_at: e.joinedAt.toISOString(),
      player: pRow ? serializePlayer(pRow) : undefined,
      possible_matches: possibleMatches,
    };
  });
}

export async function listWaitingMatchups(): Promise<Matchup[]> {
  await ensureDbReady();

  const rows = await db
    .select()
    .from(matchups)
    .where(eq(matchups.status, "waiting"))
    .orderBy(asc(matchups.createdAt));

  if (rows.length === 0) return [];

  const mIds = rows.map((m) => m.id);
  const mpRows = await db
    .select()
    .from(matchupPlayers)
    .where(inArray(matchupPlayers.matchupId, mIds));

  const pIds = Array.from(new Set(mpRows.map((mp) => mp.playerId)));
  const qIds = Array.from(new Set(mpRows.map((mp) => mp.queueEntryId)));

  const pRows =
    pIds.length > 0
      ? await db.select().from(players).where(inArray(players.id, pIds))
      : [];
  const qRows =
    qIds.length > 0
      ? await db.select().from(queueEntries).where(inArray(queueEntries.id, qIds))
      : [];

  const playerMap = new Map(pRows.map((p) => [p.id, serializePlayer(p)]));
  const queueMap = new Map(qRows.map((q) => [q.id, q.queueNumber]));

  return rows.map((m) => ({
    id: m.id,
    status: m.status as Matchup["status"],
    duration_minutes: m.durationMinutes,
    created_at: m.createdAt.toISOString(),
    players: mpRows
      .filter((mp) => mp.matchupId === m.id)
      .map((mp) => ({
        id: mp.id,
        queue_entry_id: mp.queueEntryId,
        player_id: mp.playerId,
        side: (mp.side === 0 ? 0 : 1) as 0 | 1,
        queue_number: queueMap.get(mp.queueEntryId),
        player: playerMap.get(mp.playerId) ?? {
          id: mp.playerId,
          name: "Player",
          skill_level: "intermediate",
          qr_token: "",
          wins: 0,
          losses: 0,
          draws: 0,
        },
      })),
  }));
}

export async function getNextQueueNumber(): Promise<number> {
  const res = await db
    .select({ maxNum: sql<number>`COALESCE(MAX(${queueEntries.queueNumber}), 100)` })
    .from(queueEntries);
  return Number(res[0]?.maxNum ?? 100) + 1;
}

export async function joinQueue(payload: JoinQueuePayload): Promise<QueueEntry> {
  await ensureDbReady();

  let playerRow: typeof players.$inferSelect | undefined;

  if (payload.player_id) {
    const found = await db
      .select()
      .from(players)
      .where(eq(players.id, payload.player_id))
      .limit(1);
    playerRow = found[0];
    if (!playerRow) {
      throw new Error("Selected player not found.");
    }

    const activeMap = await getPlayerActiveStatuses();
    const active = activeMap.get(playerRow.id);
    if (active) {
      throw new Error(`${playerRow.name} is already ${active}.`);
    }
  } else {
    const cleanName = (payload.name ?? "").trim();
    if (!cleanName) {
      throw new Error("Player name is required.");
    }
    const inserted = await db
      .insert(players)
      .values({
        name: cleanName,
        phone: payload.phone?.trim() || null,
        skillLevel: payload.skill_level || "intermediate",
        qrToken: makeQrToken(cleanName),
      })
      .returning();
    playerRow = inserted[0];
  }

  const nextNum = await getNextQueueNumber();
  const status = payload.auto_approve === false ? "pending" : "waiting";

  const [createdEntry] = await db
    .insert(queueEntries)
    .values({
      queueNumber: nextNum,
      playerId: playerRow.id,
      matchType: payload.match_type || "any",
      status,
    })
    .returning();

  return {
    id: createdEntry.id,
    queue_number: createdEntry.queueNumber,
    player_id: createdEntry.playerId,
    match_type: createdEntry.matchType as MatchType,
    status: createdEntry.status as QueueEntry["status"],
    joined_at: createdEntry.joinedAt.toISOString(),
    player: serializePlayer(playerRow),
  };
}

export async function listAllPlayersWithStatus(): Promise<Player[]> {
  await ensureDbReady();
  const all = await db.select().from(players);
  const activeMap = await getPlayerActiveStatuses();

  return all
    .map((p) => serializePlayer(p, activeMap.get(p.id) ?? null))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const aDiff = a.wins - a.losses;
      const bDiff = b.wins - b.losses;
      return bDiff - aDiff;
    });
}

export async function getClubAnalytics(): Promise<AnalyticsData> {
  await ensureDbReady();
  const [allPlayers, allCourts, allGames, waitingQ, pendingQ] = await Promise.all([
    db.select().from(players),
    db.select().from(courts),
    db.select().from(games),
    db.select().from(queueEntries).where(eq(queueEntries.status, "waiting")),
    db.select().from(queueEntries).where(eq(queueEntries.status, "pending")),
  ]);

  const activeGames = allGames.filter((g) => g.status === "playing");
  const finishedGames = allGames.filter((g) => g.status === "finished");
  const usableCourts = allCourts.filter((c) => c.status !== "maintenance").length || 1;
  const utilization = Math.min(100, Math.round((activeGames.length / usableCourts) * 100));

  const now = Date.now();
  const avgWait =
    waitingQ.length > 0
      ? Math.max(
          1,
          Math.round(
            waitingQ.reduce((acc, q) => acc + (now - q.joinedAt.getTime()) / 60_000, 0) /
              waitingQ.length,
          ),
        )
      : 0;

  const skillBreakdown: Record<SkillLevel, number> = {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
    pro: 0,
  };
  for (const p of allPlayers) {
    const sk = (p.skillLevel as SkillLevel) in skillBreakdown ? (p.skillLevel as SkillLevel) : "intermediate";
    skillBreakdown[sk] += 1;
  }

  const totalPoints = allGames.reduce((sum, g) => sum + g.teamAScore + g.teamBScore, 0);

  return {
    total_players: allPlayers.length,
    completed_games: finishedGames.length,
    active_games: activeGames.length,
    waiting_count: waitingQ.length,
    pending_count: pendingQ.length,
    court_utilization_pct: utilization,
    avg_wait_minutes: avgWait,
    skill_breakdown: skillBreakdown,
    recent_points_scored: totalPoints,
  };
}
