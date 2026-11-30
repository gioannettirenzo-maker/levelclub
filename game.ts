import { db } from "@/db";
import { raceResults, races, players, xpTransactions, achievements, playerAchievements, auditLogs, competitionPointRules, disciplines } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { levelForXp, titleForLevel, pointsForPosition } from "./levels";

export async function getPointsTable(): Promise<Record<number, number>> {
  const rows = await db.select().from(competitionPointRules);
  const t: Record<number, number> = {};
  for (const r of rows) t[r.position] = r.points;
  return t;
}

export type LeaderRow = {
  playerId: number; nickname: string; firstName: string; lastName: string; avatarUrl: string | null;
  points: number; wins: number; podiums: number; racesPlayed: number; level: number; title: string; totalXp: number;
};

export async function computeLeaderboard(seasonId: number, disciplineSlug?: string): Promise<LeaderRow[]> {
  // Aggregate results for season (+ optional discipline)
  const rows = await db
    .select({
      playerId: players.id,
      nickname: players.nickname,
      firstName: players.firstName,
      lastName: players.lastName,
      avatarUrl: players.avatarUrl,
      level: players.level,
      title: players.title,
      totalXp: players.totalXp,
      points: sql<number>`coalesce(sum(${raceResults.points}),0)::int`,
      wins: sql<number>`coalesce(sum(case when ${raceResults.position} = 1 then 1 else 0 end),0)::int`,
      podiums: sql<number>`coalesce(sum(case when ${raceResults.position} <= 3 then 1 else 0 end),0)::int`,
      racesPlayed: sql<number>`count(${raceResults.id})::int`,
    })
    .from(players)
    .innerJoin(raceResults, eq(raceResults.playerId, players.id))
    .innerJoin(races, eq(raceResults.raceId, races.id))
    .where(eq(races.seasonId, seasonId))
    .groupBy(players.id, players.nickname, players.firstName, players.lastName, players.avatarUrl, players.level, players.title, players.totalXp);

  // If discipline filter, need to filter via join to disciplines — redo with raw approach when needed
  if (!disciplineSlug) {
    return rows.sort((a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || b.racesPlayed - a.racesPlayed);
  }
  // Discipline-specific: query with discipline join
  const dRows = await db
    .select({
      playerId: players.id,
      nickname: players.nickname,
      firstName: players.firstName,
      lastName: players.lastName,
      avatarUrl: players.avatarUrl,
      level: players.level,
      title: players.title,
      totalXp: players.totalXp,
      points: sql<number>`coalesce(sum(${raceResults.points}),0)::int`,
      wins: sql<number>`coalesce(sum(case when ${raceResults.position} = 1 then 1 else 0 end),0)::int`,
      podiums: sql<number>`coalesce(sum(case when ${raceResults.position} <= 3 then 1 else 0 end),0)::int`,
      racesPlayed: sql<number>`count(${raceResults.id})::int`,
    })
    .from(players)
    .innerJoin(raceResults, eq(raceResults.playerId, players.id))
    .innerJoin(races, eq(raceResults.raceId, races.id))
    .innerJoin(disciplines, eq(races.disciplineId, disciplines.id))
    .where(and(eq(races.seasonId, seasonId), eq(disciplines.slug, disciplineSlug)))
    .groupBy(players.id, players.nickname, players.firstName, players.lastName, players.avatarUrl, players.level, players.title, players.totalXp);
  return dRows.sort((a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || b.racesPlayed - a.racesPlayed);
}

export async function recalcPlayerLevel(playerId: number) {
  const [p] = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  if (!p) return;
  const level = levelForXp(p.totalXp);
  const title = titleForLevel(level);
  await db.update(players).set({ level, title, updatedAt: new Date() }).where(eq(players.id, playerId));
}

export async function awardXp(params: {
  playerId: number; amount: number; reason: string; description: string;
  raceId?: number; challengeId?: number; achievementId?: number; adminId?: number;
}) {
  if (params.amount === 0) return;
  await db.insert(xpTransactions).values({
    playerId: params.playerId, amount: params.amount, reason: params.reason, description: params.description,
    raceId: params.raceId ?? null, challengeId: params.challengeId ?? null, achievementId: params.achievementId ?? null, adminId: params.adminId ?? null,
  });
  await db.update(players).set({ totalXp: sql`${players.totalXp} + ${params.amount}`, updatedAt: new Date() }).where(eq(players.id, params.playerId));
  await recalcPlayerLevel(params.playerId);
}

export async function checkAchievements(playerId: number) {
  const [p] = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  if (!p) return;
  const results = await db.select().from(raceResults).where(eq(raceResults.playerId, playerId));
  const racesPlayed = results.length;
  const wins = results.filter(r => r.position === 1).length;
  const podiums = results.filter(r => r.position <= 3).length;
  // disciplines played
  const raceIds = [...new Set(results.map(r => r.raceId))];
  let discCount = 0;
  if (raceIds.length > 0) {
    const raceRows = await db.select().from(races);
    const played = raceRows.filter(r => raceIds.includes(r.id));
    discCount = new Set(played.map(r => r.disciplineId)).size;
  }
  const allAch = await db.select().from(achievements);
  const owned = await db.select().from(playerAchievements).where(eq(playerAchievements.playerId, playerId));
  const ownedIds = new Set(owned.map(o => o.achievementId));
  for (const a of allAch) {
    if (ownedIds.has(a.id)) continue;
    let met = false;
    if (a.conditionType === "RACES") met = racesPlayed >= a.conditionValue;
    else if (a.conditionType === "WINS") met = wins >= a.conditionValue;
    else if (a.conditionType === "PODIUMS") met = podiums >= a.conditionValue;
    else if (a.conditionType === "DISCIPLINES") met = discCount >= a.conditionValue;
    else if (a.conditionType === "LEVEL") met = p.level >= a.conditionValue;
    if (met) {
      await db.insert(playerAchievements).values({ playerId, achievementId: a.id }).onConflictDoNothing();
      if (a.rewardXp > 0) {
        await awardXp({ playerId, amount: a.rewardXp, reason: "ACHIEVEMENT", description: `Achievement: ${a.name}`, achievementId: a.id });
      }
    }
  }
}

export async function audit(adminId: number | null, action: string, entityType: string, entityId: number | null, details?: unknown) {
  await db.insert(auditLogs).values({ adminId, action, entityType, entityId, details: (details as never) ?? null });
}

export async function applyResults(raceId: number, entries: { playerId: number; position: number }[], adminId: number) {
  const [race] = await db.select().from(races).where(eq(races.id, raceId)).limit(1);
  if (!race) throw new Error("Gara non trovata");
  const table = await getPointsTable();
  // Validate positions unique and players unique
  const positions = entries.map(e => e.position);
  if (new Set(positions).size !== positions.length) throw new Error("Posizioni duplicate");
  const pids = entries.map(e => e.playerId);
  if (new Set(pids).size !== pids.length) throw new Error("Giocatore duplicato");

  // Remove existing results + reverse XP
  const existing = await db.select().from(raceResults).where(eq(raceResults.raceId, raceId));
  for (const ex of existing) {
    // reverse XP via compensating transaction (keep history, never delete)
    if (ex.xpAwarded !== 0) {
      await db.insert(xpTransactions).values({
        playerId: ex.playerId, amount: -ex.xpAwarded, reason: "RACE",
        description: `Storno XP gara #${raceId} (correzione risultato)`, raceId, adminId,
      });
      await db.update(players).set({ totalXp: sql`${players.totalXp} - ${ex.xpAwarded}`, updatedAt: new Date() }).where(eq(players.id, ex.playerId));
    }
  }
  await db.delete(raceResults).where(eq(raceResults.raceId, raceId));

  // Insert new results + award XP
  for (const e of entries) {
    const points = pointsForPosition(e.position, table);
    await db.insert(raceResults).values({ raceId, playerId: e.playerId, position: e.position, points, xpAwarded: points });
    await db.insert(xpTransactions).values({
      playerId: e.playerId, amount: points, reason: "RACE",
      description: `Gara: ${race.name} — posizione ${e.position}`, raceId, adminId,
    });
    await db.update(players).set({ totalXp: sql`${players.totalXp} + ${points}`, updatedAt: new Date() }).where(eq(players.id, e.playerId));
  }
  // Recalc levels + achievements
  for (const e of entries) {
    await recalcPlayerLevel(e.playerId);
  }
  for (const ex of existing) {
    if (!entries.some(e => e.playerId === ex.playerId)) await recalcPlayerLevel(ex.playerId);
  }
  for (const e of entries) {
    await checkAchievements(e.playerId);
  }
  await db.update(races).set({ status: "CONCLUDED", updatedAt: new Date() }).where(eq(races.id, raceId));
  await audit(adminId, "APPLY_RESULTS", "race", raceId, { entries });
}
